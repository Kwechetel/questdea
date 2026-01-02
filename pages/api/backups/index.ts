import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { prisma, withRetry } from "@/lib/prisma";
import { put, list, head, del } from "@vercel/blob";
import * as fs from "fs";
import * as path from "path";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// Helper function to get backups directory (works on Vercel and local)
function getBackupsDir(): string {
  const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
  return isVercel 
    ? path.join("/tmp", "backups")
    : path.join(process.cwd(), "backups");
}

async function verifyAdmin(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Wrap session check with retry logic to handle connection terminations
    const session = await withRetry(
      async () => await getServerSession(req, res, authOptions),
      3,
      1000
    );

    if (!session || session.user?.role !== Role.ADMIN) {
      res.status(401).json({ message: "Unauthorized" });
      return null;
    }

    return session;
  } catch (error: any) {
    // If retry fails, log and return unauthorized
    console.error("Error verifying admin session:", error);
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }
}

// Helper function to list backups from Vercel Blob or local filesystem
async function listBackups(): Promise<any[]> {
  const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
  const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

  if (useBlob) {
    // List from Vercel Blob Storage
    try {
      const { blobs } = await list({ prefix: "backups/" });
      
      return blobs
        .filter((blob) => 
          blob.pathname.endsWith(".sql") || 
          blob.pathname.endsWith(".sql.gz") || 
          blob.pathname.endsWith(".json")
        )
        .map((blob) => {
          const filename = blob.pathname.replace("backups/", "");
          const sizeMB = (blob.size / (1024 * 1024)).toFixed(2);
          
          return {
            filename,
            size: parseFloat(sizeMB),
            sizeBytes: blob.size,
            createdAt: blob.uploadedAt.toISOString(),
            modifiedAt: blob.uploadedAt.toISOString(),
            isCompressed: filename.endsWith(".gz"),
            isJson: filename.endsWith(".json"),
            blobUrl: blob.url, // Store blob URL for download
          };
        })
        .sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
    } catch (error: any) {
      console.error("Error listing backups from Blob:", error);
      return [];
    }
  } else {
    // List from local filesystem
    const backupsDir = getBackupsDir();
    
    try {
      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
        return [];
      }

      const files = fs.readdirSync(backupsDir);
      
      return files
        .filter((file) => 
          file.endsWith(".sql") || 
          file.endsWith(".sql.gz") || 
          file.endsWith(".json")
        )
        .map((file) => {
          try {
            const filePath = path.join(backupsDir, file);
            const stats = fs.statSync(filePath);
            const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

            return {
              filename: file,
              size: parseFloat(sizeMB),
              sizeBytes: stats.size,
              createdAt: stats.birthtime.toISOString(),
              modifiedAt: stats.mtime.toISOString(),
              isCompressed: file.endsWith(".gz"),
              isJson: file.endsWith(".json"),
            };
          } catch (statError: any) {
            console.warn(`Error reading file stats for ${file}:`, statError);
            return {
              filename: file,
              size: 0,
              sizeBytes: 0,
              createdAt: new Date().toISOString(),
              modifiedAt: new Date().toISOString(),
              isCompressed: file.endsWith(".gz"),
              isJson: file.endsWith(".json"),
            };
          }
        })
        .filter((backup) => backup !== null)
        .sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
    } catch (readError: any) {
      console.error("Error reading backups directory:", readError);
      return [];
    }
  }
}

// GET /api/backups - List all backups
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const backups = await listBackups();
      return res.status(200).json(backups);
    } catch (error: any) {
      console.error("Error listing backups:", error);
      return res.status(500).json({
        message: "Failed to list backups",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // POST /api/backups - Create a new backup
  if (req.method === "POST") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const dbUrl = process.env.DATABASE_URL;

      if (!dbUrl) {
        return res.status(500).json({
          message: "DATABASE_URL not configured",
        });
      }

      const backupsDir = getBackupsDir();

      // Create backups directory if it doesn't exist
      try {
        if (!fs.existsSync(backupsDir)) {
          fs.mkdirSync(backupsDir, { recursive: true });
        }
      } catch (mkdirError: any) {
        console.error("Error creating backups directory:", mkdirError);
        return res.status(500).json({
          message: "Failed to create backups directory",
          error: process.env.NODE_ENV === "development" ? mkdirError.message : undefined,
        });
      }

      // Generate backup filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupFileName = `backup-${timestamp}.json`;
      const backupPath = path.join(backupsDir, backupFileName);

      // Create Prisma backup (works without pg_dump)
      async function createPrismaBackup(filePath: string, fileName: string) {
        try {
          // Export all data from all tables
          const backupData = {
            timestamp: new Date().toISOString(),
            version: "1.2", // Updated version to include Activity Logs and Page Views
            data: {
              users: await withRetry(() => prisma.user.findMany(), 3, 2000),
              leads: await withRetry(() => prisma.lead.findMany(), 3, 2000),
              clients: await withRetry(() => prisma.client.findMany(), 3, 2000),
              projects: await withRetry(() => prisma.project.findMany(), 3, 2000),
              caseStudies: await withRetry(() => prisma.caseStudy.findMany(), 3, 2000),
              insights: await withRetry(() => prisma.insight.findMany(), 3, 2000),
              teamMembers: await withRetry(() => prisma.teamMember.findMany(), 3, 2000),
              whatsAppMessages: await withRetry(() => prisma.whatsAppMessage.findMany({
                take: 10000, // Limit to prevent huge backups
                orderBy: { createdAt: "desc" },
              }), 3, 2000),
              whatsAppContacts: await withRetry(() => prisma.whatsAppContact.findMany(), 3, 2000),
              pricingTiers: await withRetry(() => prisma.pricingTier.findMany(), 3, 2000),
              additionalServices: await withRetry(() => prisma.additionalService.findMany(), 3, 2000),
              settings: await withRetry(() => prisma.setting.findMany(), 3, 2000),
              activityLogs: await withRetry(() => prisma.activityLog.findMany({
                take: 10000, // Limit to most recent 10,000 activity logs
                orderBy: { createdAt: "desc" },
              }), 3, 2000),
              pageViews: await withRetry(() => prisma.pageView.findMany({
                take: 10000, // Limit to most recent 10,000 page views
                orderBy: { createdAt: "desc" },
              }), 3, 2000),
            },
          };

          const backupContent = JSON.stringify(backupData, null, 2);
          const backupBuffer = Buffer.from(backupContent, "utf-8");
          const sizeMB = (backupBuffer.length / (1024 * 1024)).toFixed(2);

          // On Vercel, upload to Blob Storage; otherwise save to local file
          const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
          const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

          if (useBlob) {
            // Upload to Vercel Blob
            const blobPath = `backups/${fileName}`;
            const blob = await put(blobPath, backupBuffer, {
              access: "public",
              contentType: "application/json",
            });
            console.log(`✅ Prisma backup uploaded to Blob: ${fileName} (${sizeMB} MB)`);
            console.log(`   Blob URL: ${blob.url}`);
          } else {
            // Write to local file
            fs.writeFileSync(filePath, backupContent, "utf-8");
            console.log(`✅ Prisma backup created: ${path.basename(filePath)} (${sizeMB} MB)`);
          }
        } catch (error: any) {
          console.error("❌ Prisma backup failed:", error);
          // Clean up failed backup
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          throw error;
        }
      }

      // Try pg_dump first if enabled, fallback to Prisma export
      const usePgDump = process.env.USE_PG_DUMP === "true";
      
      if (usePgDump) {
        // Use pg_dump if available
        const url = new URL(dbUrl);
        const dbName = url.pathname.slice(1);
        const dbUser = url.username;
        const dbPassword = url.password;
        const dbHost = url.hostname;
        const dbPort = url.port || "5432";

        const sqlBackupPath = backupPath.replace(".json", ".sql");
        const env = {
          ...process.env,
          PGPASSWORD: dbPassword,
        };

        const pgDumpCommand = [
          "pg_dump",
          `--host=${dbHost}`,
          `--port=${dbPort}`,
          `--username=${dbUser}`,
          `--dbname=${dbName}`,
          "--no-owner",
          "--no-acl",
          "--clean",
          "--if-exists",
          "--format=plain",
          `--file=${sqlBackupPath}`,
        ].join(" ");

        // Execute backup (non-blocking response)
        execAsync(pgDumpCommand, { env })
          .then(() => {
            const stats = fs.statSync(sqlBackupPath);
            const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
            console.log(`✅ SQL backup created: ${path.basename(sqlBackupPath)} (${sizeMB} MB)`);
          })
          .catch((error) => {
            console.error("❌ pg_dump failed, using Prisma export:", error.message);
            // Fall through to Prisma export
            createPrismaBackup(backupPath, backupFileName).catch((err) => {
              console.error("❌ Prisma backup also failed:", err);
            });
          });
        
        // Return immediately with backup info
        return res.status(202).json({
          message: "Backup started",
          filename: sqlBackupPath.split(path.sep).pop() || backupFileName,
          status: "processing",
        });
      } else {
        // Use Prisma to export data (non-blocking)
        createPrismaBackup(backupPath, backupFileName)
          .then(() => {
            console.log(`✅ Backup completed: ${backupFileName}`);
          })
          .catch((error) => {
            console.error("❌ Backup failed:", error);
          });

        // Return immediately with backup info
        return res.status(202).json({
          message: "Backup started",
          filename: backupFileName,
          status: "processing",
        });
      }
    } catch (error: any) {
      console.error("Error creating backup:", error);
      return res.status(500).json({
        message: "Failed to create backup",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // DELETE /api/backups - Delete a backup
  if (req.method === "DELETE") {
    try {
      await verifyAdmin(req, res);
      if (res.headersSent) return;

      const { filename } = req.query;

      if (!filename || typeof filename !== "string") {
        return res.status(400).json({ message: "Filename is required" });
      }

      // Security: Only allow deleting .sql, .sql.gz, and .json files
      if (
        !filename.endsWith(".sql") &&
        !filename.endsWith(".sql.gz") &&
        !filename.endsWith(".json")
      ) {
        return res.status(400).json({ message: "Invalid file type" });
      }

      // Security: Prevent directory traversal
      if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
        return res.status(400).json({ message: "Invalid filename" });
      }

      const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
      const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

      if (useBlob) {
        // Delete from Vercel Blob
        const blobPath = `backups/${filename}`;
        try {
          await del(blobPath);
          return res.status(200).json({ message: "Backup deleted successfully" });
        } catch (error: any) {
          if (error.message?.includes("not found")) {
            return res.status(404).json({ message: "Backup not found" });
          }
          throw error;
        }
      } else {
        // Delete from local filesystem
        const backupsDir = getBackupsDir();
        const filePath = path.join(backupsDir, filename);

        if (!fs.existsSync(filePath)) {
          return res.status(404).json({ message: "Backup not found" });
        }

        fs.unlinkSync(filePath);
        return res.status(200).json({ message: "Backup deleted successfully" });
      }
    } catch (error: any) {
      console.error("Error deleting backup:", error);
      return res.status(500).json({
        message: "Failed to delete backup",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST", "DELETE"]);
  return res.status(405).json({ message: "Method not allowed" });
}


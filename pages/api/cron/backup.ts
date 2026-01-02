import { NextApiRequest, NextApiResponse } from "next";
import { prisma, withRetry } from "@/lib/prisma";
import { put, list, del } from "@vercel/blob";
import * as fs from "fs";
import * as path from "path";

/**
 * Cron endpoint for automatic backups
 * 
 * This endpoint can be called by:
 * - Vercel Cron Jobs (recommended) - automatically allowed when CRON_SECRET is set
 * - External cron services (cron-job.org, EasyCron, etc.) - requires ?secret=CRON_SECRET
 * - GitHub Actions - requires Authorization header or ?secret=CRON_SECRET
 * 
 * Security: 
 * - Vercel Cron Jobs are automatically allowed (Vercel handles security)
 * - External calls require CRON_SECRET in query param or Authorization header
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Check if this is a Vercel Cron Job request
  // Vercel Cron Jobs can be identified by:
  // 1. Special header (if Vercel adds it)
  // 2. User-agent containing "vercel"
  // 3. Running on Vercel with no secret provided (Vercel cron jobs don't pass secrets)
  const isVercelCron = 
    (process.env.VERCEL === "1" || process.env.VERCEL_ENV) &&
    (
      req.headers["x-vercel-cron"] === "1" ||
      req.headers["user-agent"]?.toLowerCase().includes("vercel") ||
      (!req.query.secret && !req.headers.authorization)
    );

  // Verify cron secret (required for security)
  // Vercel Cron Jobs don't automatically pass the secret, so we allow them if CRON_SECRET is set
  // For external calls, require the secret
  const cronSecret = req.headers.authorization?.replace("Bearer ", "") || 
                     req.query.secret as string;
  
  // Always log in development for debugging
  const isDev = process.env.NODE_ENV === "development";
  
  if (isDev) {
    console.log("🔍 Cron backup request received");
    console.log("   Method:", req.method);
    console.log("   Is Vercel Cron:", isVercelCron);
    console.log("   Query params:", JSON.stringify(req.query));
    console.log("   Auth header:", req.headers.authorization ? "present" : "none");
    console.log("   X-Vercel-Cron:", req.headers["x-vercel-cron"]);
    console.log("   User-Agent:", req.headers["user-agent"]);
    console.log("   Secret provided:", cronSecret ? `${cronSecret.substring(0, 16)}... (length: ${cronSecret.length})` : "none");
    console.log("   CRON_SECRET in env:", process.env.CRON_SECRET ? `${process.env.CRON_SECRET.substring(0, 16)}... (length: ${process.env.CRON_SECRET.length})` : "NOT SET");
  }
  
  if (!process.env.CRON_SECRET) {
    console.error("❌ CRON_SECRET not configured. Auto-backup disabled.");
    return res.status(500).json({
      error: "Cron secret not configured",
      message: "Please set CRON_SECRET environment variable",
    });
  }

  // If it's a Vercel Cron Job, allow it without secret (Vercel handles security)
  // Otherwise, require the secret for external calls
  if (!isVercelCron) {
    if (!cronSecret) {
      console.warn("⚠️  No secret provided in request (not a Vercel Cron)");
      return res.status(401).json({ 
        error: "Unauthorized",
        message: "No secret provided. Use ?secret=YOUR_SECRET or Authorization header"
      });
    }

    if (cronSecret !== process.env.CRON_SECRET) {
      console.warn("⚠️  Unauthorized cron request - secret mismatch");
      if (isDev) {
        console.warn("   Provided length:", cronSecret.length);
        console.warn("   Expected length:", process.env.CRON_SECRET.length);
        console.warn("   Match:", cronSecret === process.env.CRON_SECRET ? "YES" : "NO");
        console.warn("   Provided (first 16):", cronSecret.substring(0, 16));
        console.warn("   Expected (first 16):", process.env.CRON_SECRET.substring(0, 16));
      }
      return res.status(401).json({ error: "Unauthorized" });
    }
  }
  
  if (isDev) {
    console.log(isVercelCron ? "✅ Vercel Cron Job detected - allowing request" : "✅ Secret verified successfully");
  }

  // Only allow GET and POST methods
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("🔄 Starting automatic backup...");

    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      return res.status(500).json({
        error: "DATABASE_URL not configured",
      });
    }

    // Check if running on Vercel and if Blob Storage is available
    const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
    const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

    // Generate backup filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFileName = `backup-${timestamp}.json`;

    // Only create local directory if not using Blob Storage
    let backupsDir: string | undefined;
    let backupPath: string | undefined;
    
    if (!useBlob) {
      backupsDir = path.join(process.cwd(), "backups");
      backupPath = path.join(backupsDir, backupFileName);

      // Create backups directory if it doesn't exist
      try {
        if (!fs.existsSync(backupsDir)) {
          fs.mkdirSync(backupsDir, { recursive: true });
        }
      } catch (mkdirError: any) {
        console.error("Error creating backups directory:", mkdirError);
        return res.status(500).json({
          error: "Failed to create backups directory",
          message: process.env.NODE_ENV === "development" ? mkdirError.message : undefined,
        });
      }
    }

    // Create Prisma backup with retry logic for database connection
    console.log("📊 Fetching data from database...");
    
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
    
    console.log("✅ Data fetched successfully");

    const backupContent = JSON.stringify(backupData, null, 2);
    const backupBuffer = Buffer.from(backupContent, "utf-8");
    const sizeMB = (backupBuffer.length / (1024 * 1024)).toFixed(2);

    if (useBlob) {
      // Upload to Vercel Blob
      const blobPath = `backups/${backupFileName}`;
      const blob = await put(blobPath, backupBuffer, {
        access: "public",
        contentType: "application/json",
      });
      console.log(`✅ Automatic backup uploaded to Blob: ${backupFileName} (${sizeMB} MB)`);
      console.log(`   Blob URL: ${blob.url}`);
    } else {
      // Write to local file (backupPath is guaranteed to be defined here)
      if (!backupPath) {
        throw new Error("Backup path not defined for local storage");
      }
      fs.writeFileSync(backupPath, backupContent, "utf-8");
      console.log(`✅ Automatic backup created: ${backupFileName} (${sizeMB} MB)`);
    }

    // Optional: Clean old backups
    const keepDays = parseInt(process.env.BACKUP_RETENTION_DAYS || "7");
    if (keepDays > 0) {
      let deletedCount = 0;

      if (useBlob) {
        // Clean old backups from Vercel Blob
        try {
          const { blobs } = await list({ prefix: "backups/" });
          const now = Date.now();

          for (const blob of blobs) {
            if (!blob.pathname.endsWith(".json") && !blob.pathname.endsWith(".sql") && !blob.pathname.endsWith(".sql.gz")) {
              continue;
            }

            const ageInDays = (now - blob.uploadedAt.getTime()) / (1000 * 60 * 60 * 24);

            if (ageInDays > keepDays) {
              await del(blob.url);
              deletedCount++;
              console.log(`   🗑️  Deleted old backup: ${blob.pathname}`);
            }
          }
        } catch (error) {
          console.warn("⚠️  Failed to clean old backups from Blob:", error);
        }
      } else if (backupsDir) {
        // Clean old backups from local filesystem
        try {
          const files = fs.readdirSync(backupsDir);
          const now = Date.now();

          for (const file of files) {
            if (!file.endsWith(".json") && !file.endsWith(".sql") && !file.endsWith(".sql.gz")) {
              continue;
            }
            
            const filePath = path.join(backupsDir, file);
            const fileStats = fs.statSync(filePath);
            const ageInDays = (now - fileStats.mtimeMs) / (1000 * 60 * 60 * 24);

            if (ageInDays > keepDays) {
              fs.unlinkSync(filePath);
              deletedCount++;
              console.log(`   🗑️  Deleted old backup: ${file}`);
            }
          }
        } catch (error) {
          console.warn("⚠️  Failed to clean old backups:", error);
        }
      }

      if (deletedCount > 0) {
        console.log(`✅ Cleaned ${deletedCount} old backup(s)`);
      }
    }

    // Optional: Send notification
    if (process.env.BACKUP_NOTIFICATION_WEBHOOK) {
      try {
        await fetch(process.env.BACKUP_NOTIFICATION_WEBHOOK, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "success",
            timestamp: new Date().toISOString(),
            file: backupFileName,
            size: `${sizeMB} MB`,
            location: useBlob ? `blob:backups/${backupFileName}` : backupPath || "unknown",
          }),
        });
        console.log("📧 Notification sent");
      } catch (error) {
        // Don't fail if notification fails
        console.warn("⚠️  Notification failed:", error);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Backup created successfully",
      filename: backupFileName,
      size: `${sizeMB} MB`,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("❌ Automatic backup failed:", error);
    return res.status(500).json({
      error: "Backup failed",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}


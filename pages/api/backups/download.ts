import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { withRetry } from "@/lib/prisma";
import { head } from "@vercel/blob";
import * as fs from "fs";
import * as path from "path";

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

// GET /api/backups/download?filename=backup-xxx.sql
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    await verifyAdmin(req, res);
    if (res.headersSent) return;

    const { filename } = req.query;

    if (!filename || typeof filename !== "string") {
      return res.status(400).json({ message: "Filename is required" });
    }

    // Security: Only allow downloading .sql, .sql.gz, and .json files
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

    // Set appropriate headers
    const isCompressed = filename.endsWith(".gz");
    const isJson = filename.endsWith(".json");
    
    let contentType = "application/sql";
    if (isCompressed) {
      contentType = "application/gzip";
    } else if (isJson) {
      contentType = "application/json";
    }
    
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // On Vercel, download from Blob Storage; otherwise from local filesystem
    const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
    const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

    if (useBlob) {
      // Download from Vercel Blob
      const blobPath = `backups/${filename}`;
      try {
        const blob = await head(blobPath);
        if (!blob) {
          return res.status(404).json({ message: "Backup not found" });
        }
        
        // Fetch the blob content and stream it
        const response = await fetch(blob.url);
        if (!response.ok) {
          return res.status(404).json({ message: "Backup not found" });
        }
        
        const buffer = await response.arrayBuffer();
        res.send(Buffer.from(buffer));
      } catch (error: any) {
        if (error.message?.includes("not found")) {
          return res.status(404).json({ message: "Backup not found" });
        }
        throw error;
      }
    } else {
      // Download from local filesystem
      const backupsDir = path.join(process.cwd(), "backups");
      const filePath = path.join(backupsDir, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Backup not found" });
      }

      // Stream the file
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    }
  } catch (error: any) {
    console.error("Error downloading backup:", error);
    return res.status(500).json({
      message: "Failed to download backup",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}


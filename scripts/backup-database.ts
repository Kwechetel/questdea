import { PrismaClient } from "@prisma/client";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);
const prisma = new PrismaClient();

/**
 * Upload backup to cloud storage
 */
async function uploadToCloudStorage(
  backupPath: string,
  fileName: string
): Promise<void> {
  const cloudProvider = process.env.CLOUD_STORAGE_PROVIDER || "s3";

  try {
    switch (cloudProvider.toLowerCase()) {
      case "s3":
        await uploadToS3(backupPath, fileName);
        break;
      case "gcs":
      case "google":
        await uploadToGoogleCloud(backupPath, fileName);
        break;
      case "dropbox":
        await uploadToDropbox(backupPath, fileName);
        break;
      default:
        console.log(`⚠️  Unknown cloud provider: ${cloudProvider}`);
        console.log("   Supported: s3, gcs, dropbox");
    }
  } catch (error: any) {
    console.error("❌ Cloud upload failed:", error.message);
    // Don't fail the entire backup if cloud upload fails
  }
}

/**
 * Upload to AWS S3
 */
async function uploadToS3(backupPath: string, fileName: string): Promise<void> {
  const s3Bucket = process.env.S3_BUCKET_NAME;
  const s3Region = process.env.S3_REGION || "us-east-1";
  const s3AccessKey = process.env.S3_ACCESS_KEY;
  const s3SecretKey = process.env.S3_SECRET_KEY;

  if (!s3Bucket || !s3AccessKey || !s3SecretKey) {
    console.log("⚠️  S3 credentials not configured. Skipping upload.");
    return;
  }

  console.log(`   📤 Uploading to S3: s3://${s3Bucket}/${fileName}`);

  // Using AWS CLI (requires AWS CLI installed)
  const awsCommand = [
    "aws s3 cp",
    backupPath,
    `s3://${s3Bucket}/${fileName}`,
    `--region ${s3Region}`,
    "--quiet",
  ].join(" ");

  const env = {
    ...process.env,
    AWS_ACCESS_KEY_ID: s3AccessKey,
    AWS_SECRET_ACCESS_KEY: s3SecretKey,
  };

  await execAsync(awsCommand, { env });
  console.log(`   ✅ Uploaded to S3 successfully`);
}

/**
 * Upload to Google Cloud Storage
 */
async function uploadToGoogleCloud(
  backupPath: string,
  fileName: string
): Promise<void> {
  const gcsBucket = process.env.GCS_BUCKET_NAME;
  const gcsKeyFile = process.env.GCS_KEY_FILE;

  if (!gcsBucket) {
    console.log("⚠️  GCS bucket not configured. Skipping upload.");
    return;
  }

  console.log(`   📤 Uploading to GCS: gs://${gcsBucket}/${fileName}`);

  // Using gsutil (requires Google Cloud SDK installed)
  const gsutilCommand = [
    "gsutil cp",
    backupPath,
    `gs://${gcsBucket}/${fileName}`,
    "-q",
  ].join(" ");

  const env = gcsKeyFile
    ? { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: gcsKeyFile }
    : process.env;

  await execAsync(gsutilCommand, { env });
  console.log(`   ✅ Uploaded to GCS successfully`);
}

/**
 * Upload to Dropbox (using Dropbox API)
 */
async function uploadToDropbox(
  backupPath: string,
  fileName: string
): Promise<void> {
  const dropboxToken = process.env.DROPBOX_ACCESS_TOKEN;
  const dropboxPath = process.env.DROPBOX_PATH || `/backups/${fileName}`;

  if (!dropboxToken) {
    console.log("⚠️  Dropbox token not configured. Skipping upload.");
    return;
  }

  console.log(`   📤 Uploading to Dropbox: ${dropboxPath}`);

  // Read file
  const fileContent = fs.readFileSync(backupPath);

  // Upload using Dropbox API
  const response = await fetch("https://content.dropboxapi.com/2/files/upload", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${dropboxToken}`,
      "Content-Type": "application/octet-stream",
      "Dropbox-API-Arg": JSON.stringify({
        path: dropboxPath,
        mode: "overwrite",
      }),
    },
    body: fileContent,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Dropbox upload failed: ${error}`);
  }

  console.log(`   ✅ Uploaded to Dropbox successfully`);
}

/**
 * Database Backup Script
 * 
 * This script creates a backup of your PostgreSQL database using pg_dump.
 * 
 * Usage:
 *   npx tsx scripts/backup-database.ts
 * 
 * For automated backups, set up a cron job or scheduled task.
 */

async function backupDatabase() {
  const dbUrl = process.env.DATABASE_URL;
  
  if (!dbUrl) {
    console.error("❌ DATABASE_URL environment variable is not set!");
    process.exit(1);
  }

  // Parse database URL
  const url = new URL(dbUrl);
  const dbName = url.pathname.slice(1); // Remove leading '/'
  const dbUser = url.username;
  const dbPassword = url.password;
  const dbHost = url.hostname;
  const dbPort = url.port || "5432";

  // Create backups directory if it doesn't exist
  const backupsDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  // Generate backup filename with timestamp
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFileName = `backup-${timestamp}.sql`;
  const backupPath = path.join(backupsDir, backupFileName);

  console.log("🔄 Starting database backup...");
  console.log(`📦 Database: ${dbName}`);
  console.log(`💾 Backup file: ${backupPath}`);

  try {
    // Set PGPASSWORD environment variable for pg_dump
    const env = {
      ...process.env,
      PGPASSWORD: dbPassword,
    };

    // Build pg_dump command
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
      `--file=${backupPath}`,
    ].join(" ");

    // Execute backup
    await execAsync(pgDumpCommand, { env });

    // Get file size
    const stats = fs.statSync(backupPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    console.log(`✅ Backup completed successfully!`);
    console.log(`📊 File size: ${fileSizeMB} MB`);
    console.log(`📁 Location: ${backupPath}`);

    // Optional: Compress backup
    const shouldCompress = process.env.COMPRESS_BACKUP === "true";
    if (shouldCompress) {
      console.log("🗜️  Compressing backup...");
      const compressedPath = `${backupPath}.gz`;
      await execAsync(`gzip ${backupPath}`);
      const compressedStats = fs.statSync(compressedPath);
      const compressedSizeMB = (compressedStats.size / (1024 * 1024)).toFixed(2);
      console.log(`✅ Compressed to ${compressedSizeMB} MB`);
      console.log(`📁 Compressed file: ${compressedPath}`);
    }

    // Optional: Clean old backups (keep last 7 days)
    const keepDays = parseInt(process.env.BACKUP_RETENTION_DAYS || "7");
    if (keepDays > 0) {
      console.log(`🧹 Cleaning backups older than ${keepDays} days...`);
      const files = fs.readdirSync(backupsDir);
      const now = Date.now();
      let deletedCount = 0;

      for (const file of files) {
        const filePath = path.join(backupsDir, file);
        const stats = fs.statSync(filePath);
        const ageInDays = (now - stats.mtimeMs) / (1000 * 60 * 60 * 24);

        if (ageInDays > keepDays) {
          fs.unlinkSync(filePath);
          deletedCount++;
          console.log(`   🗑️  Deleted: ${file}`);
        }
      }

      if (deletedCount > 0) {
        console.log(`✅ Cleaned ${deletedCount} old backup(s)`);
      } else {
        console.log(`✅ No old backups to clean`);
      }
    }

    // Optional: Upload to cloud storage
    const uploadToCloud = process.env.UPLOAD_BACKUP === "true";
    if (uploadToCloud) {
      console.log("☁️  Uploading to cloud storage...");
      await uploadToCloudStorage(backupPath, backupFileName);
    }

    // Send notification (optional)
    if (process.env.BACKUP_NOTIFICATION_WEBHOOK) {
      try {
        await fetch(process.env.BACKUP_NOTIFICATION_WEBHOOK, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "success",
            timestamp: new Date().toISOString(),
            file: backupFileName,
            size: fileSizeMB,
            location: backupPath,
          }),
        });
        console.log("📧 Notification sent");
      } catch (error) {
        // Don't fail if notification fails
      }
    }

    console.log("\n✨ Backup process completed!");
    return backupPath;
  } catch (error: any) {
    console.error("❌ Backup failed:", error.message);
    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run backup
backupDatabase()
  .catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });


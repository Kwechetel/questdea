import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]";
import { Role } from "@prisma/client";
import { prisma, withRetry } from "@/lib/prisma";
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

// POST /api/backups/restore - Restore from a backup file
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    await verifyAdmin(req, res);
    if (res.headersSent) return;

    const { filename, clearExisting } = req.body;

    if (!filename || typeof filename !== "string") {
      return res.status(400).json({ message: "Filename is required" });
    }

    // Security: Only allow restoring .json files
    if (!filename.endsWith(".json")) {
      return res.status(400).json({
        message: "Only JSON backups can be restored. SQL backups require manual restoration.",
      });
    }

    // Security: Prevent directory traversal
    if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
      return res.status(400).json({ message: "Invalid filename" });
    }

    // On Vercel, download from Blob Storage; otherwise from local filesystem
    const isVercel = process.env.VERCEL === "1" || process.env.VERCEL_ENV;
    const useBlob = isVercel && process.env.BLOB_READ_WRITE_TOKEN;

    let fileContent: string;

    if (useBlob) {
      // Download from Vercel Blob
      const blobPath = `backups/${filename}`;
      try {
        const blob = await head(blobPath);
        if (!blob) {
          return res.status(404).json({ message: "Backup file not found" });
        }
        
        const response = await fetch(blob.url);
        if (!response.ok) {
          return res.status(404).json({ message: "Backup file not found" });
        }
        
        fileContent = await response.text();
      } catch (error: any) {
        if (error.message?.includes("not found")) {
          return res.status(404).json({ message: "Backup file not found" });
        }
        throw error;
      }
    } else {
      // Read from local filesystem
      const backupsDir = path.join(process.cwd(), "backups");
      const filePath = path.join(backupsDir, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Backup file not found" });
      }

      fileContent = fs.readFileSync(filePath, "utf-8");
    }

    // Parse backup file
    const backupData = JSON.parse(fileContent);

    if (!backupData.data || !backupData.version) {
      return res.status(400).json({
        message: "Invalid backup file format",
      });
    }

    console.log(`🔄 Starting restore from: ${filename}`);

    // Clear existing data if requested
    if (clearExisting) {
      console.log("🗑️  Clearing existing data...");
      
      // Delete in correct order to respect foreign key constraints with retry
      await withRetry(() => prisma.whatsAppMessage.deleteMany());
      await withRetry(() => prisma.whatsAppContact.deleteMany());
      await withRetry(() => prisma.project.deleteMany());
      await withRetry(() => prisma.client.deleteMany());
      await withRetry(() => prisma.lead.deleteMany());
      await withRetry(() => prisma.caseStudy.deleteMany());
      await withRetry(() => prisma.insight.deleteMany());
      await withRetry(() => prisma.teamMember.deleteMany());
      await withRetry(() => prisma.pricingTier.deleteMany());
      await withRetry(() => prisma.additionalService.deleteMany());
      await withRetry(() => prisma.activityLog.deleteMany());
      await withRetry(() => prisma.pageView.deleteMany());
      // Note: We don't delete users or settings to preserve admin accounts and configuration
    }

    // Restore data
    const restoreResults = {
      users: 0,
      leads: 0,
      clients: 0,
      projects: 0,
      caseStudies: 0,
      insights: 0,
      teamMembers: 0,
      whatsAppMessages: 0,
      whatsAppContacts: 0,
      pricingTiers: 0,
      additionalServices: 0,
      settings: 0,
      activityLogs: 0,
      pageViews: 0,
    };

    try {
      // Restore users (skip if they already exist to preserve admin accounts)
      if (backupData.data.users && Array.isArray(backupData.data.users)) {
        for (const user of backupData.data.users) {
          try {
            await withRetry(() =>
              prisma.user.upsert({
                where: { email: user.email },
                update: {
                  name: user.name,
                  passwordHash: user.passwordHash,
                  role: user.role,
                },
                create: user,
              })
            );
            restoreResults.users++;
          } catch (error) {
            console.warn(`Skipped user ${user.email}:`, error);
          }
        }
      }

      // Restore leads (batch for better performance)
      if (backupData.data.leads && Array.isArray(backupData.data.leads)) {
        const BATCH_SIZE = 100;
        for (let i = 0; i < backupData.data.leads.length; i += BATCH_SIZE) {
          const batch = backupData.data.leads.slice(i, i + BATCH_SIZE);
          try {
            await withRetry(async () => {
              await prisma.lead.createMany({
                data: batch.map((lead: any) => ({
                  id: lead.id,
                  name: lead.name,
                  email: lead.email,
                  phone: lead.phone,
                  business: lead.business,
                  budget: lead.budget,
                  message: lead.message,
                  status: lead.status,
                  createdAt: new Date(lead.createdAt),
                  updatedAt: new Date(lead.updatedAt),
                })),
                skipDuplicates: true,
              });
            });
            restoreResults.leads += batch.length;
          } catch (error) {
            console.warn(`Skipped lead batch ${i}-${i + batch.length}:`, error);
            // Fallback to individual creates
            for (const lead of batch) {
              try {
                await withRetry(() =>
                  prisma.lead.create({
                    data: {
                      id: lead.id,
                      name: lead.name,
                      email: lead.email,
                      phone: lead.phone,
                      business: lead.business,
                      budget: lead.budget,
                      message: lead.message,
                      status: lead.status,
                      createdAt: new Date(lead.createdAt),
                      updatedAt: new Date(lead.updatedAt),
                    },
                  })
                );
                restoreResults.leads++;
              } catch (err) {
                console.warn(`Skipped lead ${lead.id}:`, err);
              }
            }
          }
        }
      }

      // Restore clients (after users)
      if (backupData.data.clients && Array.isArray(backupData.data.clients)) {
        for (const client of backupData.data.clients) {
          try {
            await withRetry(() =>
              prisma.client.upsert({
                where: { userId: client.userId },
                update: {
                  companyName: client.companyName,
                  phone: client.phone,
                },
                create: {
                  id: client.id,
                  userId: client.userId,
                  companyName: client.companyName,
                  phone: client.phone,
                  createdAt: new Date(client.createdAt),
                },
              })
            );
            restoreResults.clients++;
          } catch (error) {
            console.warn(`Skipped client ${client.id}:`, error);
          }
        }
      }

      // Restore projects (after clients)
      if (backupData.data.projects && Array.isArray(backupData.data.projects)) {
        for (const project of backupData.data.projects) {
          try {
            await withRetry(() =>
              prisma.project.create({
                data: {
                  id: project.id,
                  clientId: project.clientId,
                  title: project.title,
                  status: project.status,
                  description: project.description,
                  createdAt: new Date(project.createdAt),
                  updatedAt: new Date(project.updatedAt),
                },
              })
            );
            restoreResults.projects++;
          } catch (error) {
            console.warn(`Skipped project ${project.id}:`, error);
          }
        }
      }

      // Restore case studies
      if (
        backupData.data.caseStudies &&
        Array.isArray(backupData.data.caseStudies)
      ) {
        for (const caseStudy of backupData.data.caseStudies) {
          try {
            await withRetry(() =>
              prisma.caseStudy.upsert({
                where: { slug: caseStudy.slug },
                update: {
                  title: caseStudy.title,
                  summary: caseStudy.summary,
                  stack: caseStudy.stack,
                  coverImageUrl: caseStudy.coverImageUrl,
                  body: caseStudy.body,
                  published: caseStudy.published,
                  updatedAt: new Date(),
                },
                create: {
                  id: caseStudy.id,
                  title: caseStudy.title,
                  slug: caseStudy.slug,
                  summary: caseStudy.summary,
                  stack: caseStudy.stack,
                  coverImageUrl: caseStudy.coverImageUrl,
                  body: caseStudy.body,
                  published: caseStudy.published,
                  createdAt: new Date(caseStudy.createdAt),
                  updatedAt: new Date(caseStudy.updatedAt),
                },
              })
            );
            restoreResults.caseStudies++;
          } catch (error) {
            console.warn(`Skipped case study ${caseStudy.slug}:`, error);
          }
        }
      }

      // Restore insights
      if (backupData.data.insights && Array.isArray(backupData.data.insights)) {
        for (const insight of backupData.data.insights) {
          try {
            await withRetry(() =>
              prisma.insight.upsert({
                where: { slug: insight.slug },
                update: {
                  title: insight.title,
                  description: insight.description,
                  category: insight.category,
                  readTime: insight.readTime,
                  author: insight.author,
                  tags: insight.tags,
                  featured: insight.featured,
                  body: insight.body,
                  published: insight.published,
                  updatedAt: new Date(),
                },
                create: {
                  id: insight.id,
                  title: insight.title,
                  slug: insight.slug,
                  description: insight.description,
                  category: insight.category,
                  readTime: insight.readTime,
                  author: insight.author,
                  tags: insight.tags,
                  featured: insight.featured,
                  body: insight.body,
                  published: insight.published,
                  createdAt: new Date(insight.createdAt),
                  updatedAt: new Date(insight.updatedAt),
                },
              })
            );
            restoreResults.insights++;
          } catch (error) {
            console.warn(`Skipped insight ${insight.slug}:`, error);
          }
        }
      }

      // Restore team members
      if (
        backupData.data.teamMembers &&
        Array.isArray(backupData.data.teamMembers)
      ) {
        for (const member of backupData.data.teamMembers) {
          try {
            await withRetry(() =>
              prisma.teamMember.upsert({
                where: { id: member.id },
                update: {
                  name: member.name,
                  role: member.role,
                  image: member.image,
                  description: member.description,
                  facebookUrl: member.facebookUrl,
                  linkedinUrl: member.linkedinUrl,
                  order: member.order,
                  updatedAt: new Date(),
                },
                create: {
                  id: member.id,
                  name: member.name,
                  role: member.role,
                  image: member.image,
                  description: member.description,
                  facebookUrl: member.facebookUrl,
                  linkedinUrl: member.linkedinUrl,
                  order: member.order,
                  createdAt: new Date(member.createdAt),
                  updatedAt: new Date(member.updatedAt),
                },
              })
            );
            restoreResults.teamMembers++;
          } catch (error) {
            console.warn(`Skipped team member ${member.id}:`, error);
          }
        }
      }

      // Restore WhatsApp contacts
      if (
        backupData.data.whatsAppContacts &&
        Array.isArray(backupData.data.whatsAppContacts)
      ) {
        for (const contact of backupData.data.whatsAppContacts) {
          try {
            await withRetry(() =>
              prisma.whatsAppContact.upsert({
                where: { phoneNumber: contact.phoneNumber },
                update: {
                  name: contact.name,
                  email: contact.email,
                  notes: contact.notes,
                  isPinned: contact.isPinned,
                  lastReadAt: contact.lastReadAt
                    ? new Date(contact.lastReadAt)
                    : null,
                  updatedAt: new Date(),
                },
                create: {
                  id: contact.id,
                  phoneNumber: contact.phoneNumber,
                  name: contact.name,
                  email: contact.email,
                  notes: contact.notes,
                  isPinned: contact.isPinned || false,
                  lastReadAt: contact.lastReadAt
                    ? new Date(contact.lastReadAt)
                    : null,
                  createdAt: new Date(contact.createdAt),
                  updatedAt: new Date(contact.updatedAt),
                },
              })
            );
            restoreResults.whatsAppContacts++;
          } catch (error) {
            console.warn(`Skipped contact ${contact.phoneNumber}:`, error);
          }
        }
      }

      // Restore WhatsApp messages (batch for better performance)
      if (
        backupData.data.whatsAppMessages &&
        Array.isArray(backupData.data.whatsAppMessages)
      ) {
        const messagesToRestore = backupData.data.whatsAppMessages.slice(0, 10000);
        const BATCH_SIZE = 50; // Smaller batches for messages due to upsert complexity
        
        for (let i = 0; i < messagesToRestore.length; i += BATCH_SIZE) {
          const batch = messagesToRestore.slice(i, i + BATCH_SIZE);
          
          // Use transaction for batch upserts
          try {
            await withRetry(async () => {
              await prisma.$transaction(
                batch.map((message: any) =>
                  prisma.whatsAppMessage.upsert({
                    where: { messageId: message.messageId },
                    update: {
                      from: message.from,
                      to: message.to,
                      text: message.text,
                      type: message.type,
                      direction: message.direction,
                      status: message.status,
                      mediaUrl: message.mediaUrl,
                      timestamp: new Date(message.timestamp),
                      updatedAt: new Date(),
                    },
                    create: {
                      id: message.id,
                      messageId: message.messageId,
                      from: message.from,
                      to: message.to,
                      text: message.text,
                      type: message.type,
                      direction: message.direction,
                      status: message.status,
                      mediaUrl: message.mediaUrl,
                      timestamp: new Date(message.timestamp),
                      createdAt: new Date(message.createdAt),
                      updatedAt: new Date(message.updatedAt),
                    },
                  })
                ),
                { timeout: 30000 } // 30 second timeout per batch
              );
            });
            restoreResults.whatsAppMessages += batch.length;
          } catch (error) {
            console.warn(`Skipped message batch ${i}-${i + batch.length}:`, error);
            // Fallback to individual upserts with retry
            for (const message of batch) {
              try {
                await withRetry(() =>
                  prisma.whatsAppMessage.upsert({
                    where: { messageId: message.messageId },
                    update: {
                      from: message.from,
                      to: message.to,
                      text: message.text,
                      type: message.type,
                      direction: message.direction,
                      status: message.status,
                      mediaUrl: message.mediaUrl,
                      timestamp: new Date(message.timestamp),
                      updatedAt: new Date(),
                    },
                    create: {
                      id: message.id,
                      messageId: message.messageId,
                      from: message.from,
                      to: message.to,
                      text: message.text,
                      type: message.type,
                      direction: message.direction,
                      status: message.status,
                      mediaUrl: message.mediaUrl,
                      timestamp: new Date(message.timestamp),
                      createdAt: new Date(message.createdAt),
                      updatedAt: new Date(message.updatedAt),
                    },
                  })
                );
                restoreResults.whatsAppMessages++;
              } catch (err) {
                console.warn(`Skipped message ${message.messageId}:`, err);
              }
            }
          }
        }
      }

      // Restore pricing tiers
      if (backupData.data.pricingTiers && Array.isArray(backupData.data.pricingTiers)) {
        for (const tier of backupData.data.pricingTiers) {
          try {
            await withRetry(() =>
              prisma.pricingTier.upsert({
                where: { tierNumber: tier.tierNumber },
                update: {
                  title: tier.title,
                  price: tier.price,
                  description: tier.description,
                  features: tier.features,
                  color: tier.color,
                  colorDark: tier.colorDark,
                  deliverables: tier.deliverables,
                  bestFor: tier.bestFor,
                  outcome: tier.outcome,
                  isActive: tier.isActive,
                  order: tier.order,
                  updatedAt: new Date(),
                },
                create: {
                  id: tier.id,
                  tierNumber: tier.tierNumber,
                  title: tier.title,
                  price: tier.price,
                  description: tier.description,
                  features: tier.features,
                  color: tier.color,
                  colorDark: tier.colorDark,
                  deliverables: tier.deliverables,
                  bestFor: tier.bestFor,
                  outcome: tier.outcome,
                  isActive: tier.isActive,
                  order: tier.order,
                  createdAt: new Date(tier.createdAt),
                  updatedAt: new Date(tier.updatedAt),
                },
              })
            );
            restoreResults.pricingTiers++;
          } catch (error) {
            console.warn(`Skipped pricing tier ${tier.tierNumber}:`, error);
          }
        }
      }

      // Restore additional services
      if (backupData.data.additionalServices && Array.isArray(backupData.data.additionalServices)) {
        for (const service of backupData.data.additionalServices) {
          try {
            await withRetry(() =>
              prisma.additionalService.upsert({
                where: { id: service.id },
                update: {
                  title: service.title,
                  price: service.price,
                  description: service.description,
                  features: service.features,
                  deliverables: service.deliverables,
                  bestFor: service.bestFor,
                  outcome: service.outcome,
                  icon: service.icon,
                  color: service.color,
                  colorDark: service.colorDark,
                  isActive: service.isActive,
                  order: service.order,
                  updatedAt: new Date(),
                },
                create: {
                  id: service.id,
                  title: service.title,
                  price: service.price,
                  description: service.description,
                  features: service.features,
                  deliverables: service.deliverables,
                  bestFor: service.bestFor,
                  outcome: service.outcome,
                  icon: service.icon,
                  color: service.color,
                  colorDark: service.colorDark,
                  isActive: service.isActive,
                  order: service.order,
                  createdAt: new Date(service.createdAt),
                  updatedAt: new Date(service.updatedAt),
                },
              })
            );
            restoreResults.additionalServices++;
          } catch (error) {
            console.warn(`Skipped additional service ${service.id}:`, error);
          }
        }
      }

      // Restore settings (upsert by key)
      if (backupData.data.settings && Array.isArray(backupData.data.settings)) {
        for (const setting of backupData.data.settings) {
          try {
            await withRetry(() =>
              prisma.setting.upsert({
                where: { key: setting.key },
                update: {
                  value: setting.value,
                  description: setting.description || null,
                  updatedBy: setting.updatedBy || null,
                  updatedAt: new Date(),
                },
                create: {
                  key: setting.key,
                  value: setting.value,
                  description: setting.description || null,
                  updatedBy: setting.updatedBy || null,
                },
              })
            );
            restoreResults.settings++;
          } catch (error) {
            console.warn(`Skipped setting ${setting.key}:`, error);
          }
        }
      }

      // Restore activity logs (batch for better performance)
      if (backupData.data.activityLogs && Array.isArray(backupData.data.activityLogs)) {
        const BATCH_SIZE = 100;
        for (let i = 0; i < backupData.data.activityLogs.length; i += BATCH_SIZE) {
          const batch = backupData.data.activityLogs.slice(i, i + BATCH_SIZE);
          try {
            await withRetry(async () => {
              await prisma.activityLog.createMany({
                data: batch.map((log: any) => ({
                  id: log.id,
                  userId: log.userId,
                  userName: log.userName,
                  userEmail: log.userEmail,
                  activityType: log.activityType,
                  description: log.description,
                  metadata: log.metadata,
                  ipAddress: log.ipAddress,
                  userAgent: log.userAgent,
                  createdAt: new Date(log.createdAt),
                })),
                skipDuplicates: true,
              });
            });
            restoreResults.activityLogs += batch.length;
          } catch (error) {
            console.warn(`Skipped activity log batch ${i}-${i + batch.length}:`, error);
            // Fallback to individual creates
            for (const log of batch) {
              try {
                await withRetry(() =>
                  prisma.activityLog.create({
                    data: {
                      id: log.id,
                      userId: log.userId,
                      userName: log.userName,
                      userEmail: log.userEmail,
                      activityType: log.activityType,
                      description: log.description,
                      metadata: log.metadata,
                      ipAddress: log.ipAddress,
                      userAgent: log.userAgent,
                      createdAt: new Date(log.createdAt),
                    },
                  })
                );
                restoreResults.activityLogs++;
              } catch (err) {
                console.warn(`Skipped activity log ${log.id}:`, err);
              }
            }
          }
        }
      }

      // Restore page views (batch for better performance)
      if (backupData.data.pageViews && Array.isArray(backupData.data.pageViews)) {
        const BATCH_SIZE = 100;
        for (let i = 0; i < backupData.data.pageViews.length; i += BATCH_SIZE) {
          const batch = backupData.data.pageViews.slice(i, i + BATCH_SIZE);
          try {
            await withRetry(async () => {
              await prisma.pageView.createMany({
                data: batch.map((view: any) => ({
                  id: view.id,
                  path: view.path,
                  referrer: view.referrer,
                  userAgent: view.userAgent,
                  ipAddress: view.ipAddress,
                  country: view.country,
                  isNewVisitor: view.isNewVisitor,
                  sessionId: view.sessionId,
                  createdAt: new Date(view.createdAt),
                })),
                skipDuplicates: true,
              });
            });
            restoreResults.pageViews += batch.length;
          } catch (error) {
            console.warn(`Skipped page view batch ${i}-${i + batch.length}:`, error);
            // Fallback to individual creates
            for (const view of batch) {
              try {
                await withRetry(() =>
                  prisma.pageView.create({
                    data: {
                      id: view.id,
                      path: view.path,
                      referrer: view.referrer,
                      userAgent: view.userAgent,
                      ipAddress: view.ipAddress,
                      country: view.country,
                      isNewVisitor: view.isNewVisitor,
                      sessionId: view.sessionId,
                      createdAt: new Date(view.createdAt),
                    },
                  })
                );
                restoreResults.pageViews++;
              } catch (err) {
                console.warn(`Skipped page view ${view.id}:`, err);
              }
            }
          }
        }
      }

      console.log("✅ Restore completed:", restoreResults);

      return res.status(200).json({
        message: "Backup restored successfully",
        results: restoreResults,
      });
    } catch (error: any) {
      console.error("❌ Restore failed:", error);
      return res.status(500).json({
        message: "Failed to restore backup",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  } catch (error: any) {
    console.error("Error restoring backup:", error);
    return res.status(500).json({
      message: "Failed to restore backup",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}


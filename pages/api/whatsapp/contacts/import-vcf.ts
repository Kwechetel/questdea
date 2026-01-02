import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

// Helper function to verify admin access
async function verifyAdmin(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);

  if (!session) {
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }

  if (session.user.role !== Role.ADMIN) {
    res.status(403).json({ message: "Forbidden - Admin access required" });
    return null;
  }

  return session;
}

// Parse VCF (vCard) content
function parseVCF(vcfContent: string): Array<{ phoneNumber: string; name: string; email?: string; notes?: string }> {
  const contacts: Array<{ phoneNumber: string; name: string; email?: string; notes?: string }> = [];
  
  // Split by BEGIN:VCARD to get individual contacts
  const vcardBlocks = vcfContent.split(/BEGIN:VCARD/i);
  
  for (const block of vcardBlocks) {
    if (!block.trim() || !block.includes("END:VCARD")) continue;
    
    const lines = block.split(/\r?\n/);
    let name = "";
    let phoneNumber = "";
    let email = "";
    const notes: string[] = [];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.startsWith("END:VCARD")) continue;
      
      // Parse FN (Full Name) or N (Name)
      if (trimmedLine.startsWith("FN:")) {
        name = trimmedLine.substring(3).trim();
      } else if (trimmedLine.startsWith("N:")) {
        // N format: Family;Given;Additional;Prefix;Suffix
        const nameParts = trimmedLine.substring(2).split(";").filter(p => p.trim());
        if (nameParts.length > 0) {
          // Combine name parts
          name = nameParts.reverse().join(" ").trim() || nameParts.join(" ").trim();
        }
      }
      
      // Parse TEL (Telephone)
      if (trimmedLine.startsWith("TEL") || trimmedLine.startsWith("TEL;")) {
        // Handle TEL;TYPE=CELL:+1234567890 or TEL:+1234567890
        const telMatch = trimmedLine.match(/TEL[^:]*:(.+)/i);
        if (telMatch && telMatch[1]) {
          const tel = telMatch[1].trim();
          // Take the first phone number if multiple
          if (!phoneNumber) {
            phoneNumber = tel;
          }
        }
      }
      
      // Parse EMAIL
      if (trimmedLine.startsWith("EMAIL") || trimmedLine.startsWith("EMAIL;")) {
        const emailMatch = trimmedLine.match(/EMAIL[^:]*:(.+)/i);
        if (emailMatch && emailMatch[1]) {
          email = emailMatch[1].trim();
        }
      }
      
      // Parse NOTE
      if (trimmedLine.startsWith("NOTE:")) {
        notes.push(trimmedLine.substring(5).trim());
      }
    }
    
    // Normalize phone number
    if (phoneNumber) {
      phoneNumber = phoneNumber.replace(/\s+/g, "").replace(/[^\d+]/g, "");
      if (!phoneNumber.startsWith("+")) {
        // Try to add country code if missing (default to +1 for US)
        // In production, you might want to detect country code
        phoneNumber = `+${phoneNumber}`;
      }
    }
    
    // Only add contact if we have at least name or phone number
    if (name || phoneNumber) {
      contacts.push({
        phoneNumber: phoneNumber || `+unknown${contacts.length}`, // Fallback if no phone
        name: name || phoneNumber || "Unknown Contact",
        email: email || undefined,
        notes: notes.length > 0 ? notes.join("\n") : undefined,
      });
    }
  }
  
  return contacts;
}

// POST /api/whatsapp/contacts/import-vcf - Import contacts from VCF
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const session = await verifyAdmin(req, res);
  if (!session) return;

  try {
    const { vcfContent } = req.body;

    if (!vcfContent || typeof vcfContent !== "string") {
      return res.status(400).json({ message: "VCF content is required" });
    }

    if (!prisma.whatsAppContact) {
      return res.status(500).json({
        message: "WhatsAppContact model not found. Please run 'npx prisma generate' and restart your dev server.",
      });
    }

    // Parse VCF
    const contacts = parseVCF(vcfContent);

    if (contacts.length === 0) {
      return res.status(400).json({ message: "No valid contacts found in VCF file" });
    }

    // Import contacts (upsert - update if exists, create if not)
    const results = {
      created: 0,
      updated: 0,
      errors: [] as string[],
    };

    for (const contact of contacts) {
      try {
        // Skip contacts without valid phone numbers
        if (!contact.phoneNumber || contact.phoneNumber.startsWith("+unknown")) {
          results.errors.push(`${contact.name || "Unknown"}: No valid phone number`);
          continue;
        }

        const existing = await prisma.whatsAppContact.findUnique({
          where: { phoneNumber: contact.phoneNumber },
        });

        if (existing) {
          await prisma.whatsAppContact.update({
            where: { phoneNumber: contact.phoneNumber },
            data: {
              name: contact.name,
              email: contact.email || null,
              notes: contact.notes || null,
            },
          });
          results.updated++;
        } else {
          await prisma.whatsAppContact.create({
            data: {
              phoneNumber: contact.phoneNumber,
              name: contact.name,
              email: contact.email || null,
              notes: contact.notes || null,
            },
          });
          results.created++;
        }
      } catch (error: any) {
        results.errors.push(`${contact.phoneNumber || contact.name}: ${error.message}`);
      }
    }

    return res.status(200).json({
      message: "VCF import completed",
      results,
    });
  } catch (error: any) {
    console.error("Error importing VCF:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}


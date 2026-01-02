import { prisma } from "@/lib/prisma";

export interface AutoReplySettings {
  directWhatsAppEnabled: boolean;
  directWhatsAppMessage: string | null;
  widgetEnabled: boolean;
  widgetMessage: string | null;
  adminAssistantName: string;
}

/**
 * Get auto-reply settings from database
 * Returns default values if settings don't exist
 */
export async function getAutoReplySettings(): Promise<AutoReplySettings> {
  try {
    const settings = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            "whatsappDirectAutoReplyEnabled",
            "whatsappDirectAutoReplyMessage",
            "whatsappWidgetAutoReplyEnabled",
            "whatsappWidgetAutoReplyMessage",
            "adminAssistantName",
          ],
        },
      },
    });

    const settingsMap = new Map(settings.map((s) => [s.key, s.value]));

    return {
      directWhatsAppEnabled: settingsMap.get("whatsappDirectAutoReplyEnabled") === "true",
      directWhatsAppMessage: settingsMap.get("whatsappDirectAutoReplyMessage") || null,
      widgetEnabled: settingsMap.get("whatsappWidgetAutoReplyEnabled") === "true",
      widgetMessage: settingsMap.get("whatsappWidgetAutoReplyMessage") || null,
      adminAssistantName: settingsMap.get("adminAssistantName") || "Admin",
    };
  } catch (error: any) {
    console.error("Error fetching auto-reply settings:", error);
    // Return defaults on error
    return {
      directWhatsAppEnabled: true, // Default enabled
      directWhatsAppMessage: null,
      widgetEnabled: true, // Default enabled
      widgetMessage: null,
      adminAssistantName: process.env.ADMIN_ASSISTANT_NAME || "Admin",
    };
  }
}

/**
 * Format auto-reply message by replacing placeholders
 * - {name} or ^{name} -> replaced with admin's first name
 * - ^Admin -> replaced with admin's first name
 */
export function formatAutoReplyMessage(
  message: string,
  adminAssistantName: string
): string {
  const adminFirstName = adminAssistantName.split(" ")[0];
  
  // Replace {name} or ^{name} with actual name
  let formatted = message.replace(/\{name\}/g, adminFirstName);
  formatted = formatted.replace(/\^\{name\}/g, `^${adminFirstName}`);
  
  // Replace ^Admin with actual name
  formatted = formatted.replace(/\^Admin/g, `^${adminFirstName}`);
  
  return formatted;
}



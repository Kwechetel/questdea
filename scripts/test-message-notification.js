/**
 * Test script to verify WhatsApp message notifications are working
 * This simulates what happens when a new message arrives
 * 
 * Run with: node scripts/test-message-notification.js
 * Requires Node.js 18+ (for fetch API)
 */

require('dotenv').config({ path: '.env.local' });

// Use node-fetch if available, otherwise use global fetch (Node 18+)
let fetch;
try {
  fetch = require('node-fetch');
} catch (e) {
  // Use global fetch (Node 18+)
  if (typeof globalThis.fetch === 'undefined') {
    console.error('❌ fetch is not available. Please use Node.js 18+ or install node-fetch: npm install node-fetch');
    process.exit(1);
  }
  fetch = globalThis.fetch;
}

async function testNotification() {
  console.log('🧪 Testing WhatsApp Message Notification System\n');
  
  // Check environment variables
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  
  console.log('📋 Environment Check:');
  console.log(`   WHATSAPP_ADMIN_PHONE: ${adminPhone ? '✅ Set' : '❌ NOT SET'}`);
  if (adminPhone) {
    console.log(`   Value: ${adminPhone}`);
  }
  console.log(`   WHATSAPP_PHONE_NUMBER_ID: ${phoneNumberId ? '✅ Set' : '❌ NOT SET'}`);
  console.log(`   WHATSAPP_ACCESS_TOKEN: ${accessToken ? '✅ Set' : '❌ NOT SET'}`);
  console.log('');
  
  if (!adminPhone) {
    console.error('❌ WHATSAPP_ADMIN_PHONE is not set!');
    console.error('   Please add WHATSAPP_ADMIN_PHONE=+263713147736 to your .env.local file');
    process.exit(1);
  }
  
  if (!phoneNumberId || !accessToken) {
    console.error('❌ WhatsApp credentials not configured!');
    console.error('   Please set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN');
    process.exit(1);
  }
  
  // Format test notification (same as webhook - formatMessageNotification)
  function formatMessageNotification(data) {
    let message = `📨 *New WhatsApp Message*\n\n`;
    message += `*From:* ${data.contactName}\n`;
    message += `*Phone:* ${data.phoneNumber}\n\n`;
    
    if (data.messageType === "text" && data.messageText) {
      const truncatedMessage =
        data.messageText.length > 200
          ? data.messageText.substring(0, 200) + "..."
          : data.messageText;
      message += `*Message:*\n${truncatedMessage}\n\n`;
    } else {
      message += `*Type:* ${data.messageType}\n\n`;
    }
    
    const dashboardUrl = process.env.NEXTAUTH_URL || "https://lastte.vercel.app";
    message += `💬 Reply: ${dashboardUrl}/admin/whatsapp-chat?phone=${encodeURIComponent(data.phoneNumber)}`;
    
    return message;
  }
  
  const testNotification = formatMessageNotification({
    contactName: 'Test Contact',
    phoneNumber: '+1234567890',
    messageText: 'This is a test message to verify notifications are working! 🧪',
    messageType: 'text',
  });
  
  console.log('📝 Test Notification Message:');
  console.log('─'.repeat(50));
  console.log(testNotification);
  console.log('─'.repeat(50));
  console.log('');
  
  console.log(`📤 Sending test notification to ${adminPhone}...\n`);
  
  // Send WhatsApp message (same logic as lib/whatsapp.ts)
  async function sendWhatsAppMessage(phoneNumber, message) {
    // Validate and clean token format
    let cleanToken = accessToken.trim();
    
    // Remove any quotes if present
    if ((cleanToken.startsWith('"') && cleanToken.endsWith('"')) ||
        (cleanToken.startsWith("'") && cleanToken.endsWith("'"))) {
      cleanToken = cleanToken.slice(1, -1);
    }
    
    // Remove any leading/trailing whitespace again
    cleanToken = cleanToken.trim();
    
    // Check if token starts with EAA (or has extra character)
    if (!cleanToken.startsWith('EAA') && !cleanToken.startsWith('yEAA')) {
      return {
        success: false,
        error: "Invalid access token format. Token should start with 'EAA'.",
      };
    }
    
    // Use the cleaned token
    const finalToken = cleanToken;
    
    // Format phone number (remove any non-digit characters except +)
    const formattedPhone = phoneNumber.replace(/[^\d+]/g, "");
    // Ensure it starts with + if it doesn't
    const toPhone = formattedPhone.startsWith("+")
      ? formattedPhone
      : `+${formattedPhone}`;
    
    const messageData = {
      messaging_product: "whatsapp",
      to: toPhone,
      type: "text",
      text: {
        body: message,
      },
    };
    
    try {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${finalToken}`,
          },
          body: JSON.stringify(messageData),
        }
      );
      
      const data = await response.json();
      
      if (!response.ok) {
        console.error("WhatsApp API error:", JSON.stringify(data, null, 2));
        
        return {
          success: false,
          error: data.error?.message || "Failed to send WhatsApp message",
          errorCode: data.error?.code,
          errorSubcode: data.error?.error_subcode,
        };
      }
      
      return {
        success: true,
        messageId: data.messages?.[0]?.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || "Failed to send WhatsApp message",
      };
    }
  }
  
  try {
    const result = await sendWhatsAppMessage(adminPhone, testNotification);
    
    if (result.success) {
      console.log('✅ Test notification sent successfully!');
      console.log(`   Message ID: ${result.messageId}`);
      console.log('   📱 Check your phone (+263713147736) for the notification');
    } else {
      console.error('❌ Test notification failed!');
      console.error(`   Error: ${result.error}`);
      console.error(`   Error Code: ${result.errorCode}`);
      console.error(`   Error Subcode: ${result.errorSubcode}`);
      
      if (result.errorCode === 131047) {
        console.error('\n⚠️  24-HOUR WINDOW RESTRICTION:');
        console.error('   You must send a message to your business WhatsApp number first!');
        console.error(`   Business Number: ${phoneNumberId}`);
        console.error('   This opens a 24-hour messaging window.');
      } else if (result.errorCode === 190) {
        console.error('\n⚠️  INVALID ACCESS TOKEN:');
        console.error('   Your WHATSAPP_ACCESS_TOKEN may have expired or is invalid.');
        console.error('   Generate a new token from Meta Business Manager.');
      } else if (result.errorCode === 10) {
        console.error('\n⚠️  PERMISSION DENIED:');
        console.error('   Your token needs "whatsapp_business_messaging" permission.');
        console.error('   See WHATSAPP_PERMISSIONS_FIX.md for instructions.');
      }
    }
  } catch (error) {
    console.error('❌ Exception sending test notification:', error);
    console.error('   Error:', error.message);
  }
}

// Run test
testNotification()
  .then(() => {
    console.log('\n✅ Test completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });


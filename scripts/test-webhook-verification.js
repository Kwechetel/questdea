/**
 * Test script to verify webhook endpoint is accessible and working
 * 
 * Usage:
 *   node scripts/test-webhook-verification.js
 * 
 * Make sure to set WHATSAPP_WEBHOOK_TOKEN in your .env.local first
 */

require('dotenv').config({ path: '.env.local' });

const webhookToken = process.env.WHATSAPP_WEBHOOK_TOKEN;
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
const webhookPath = '/api/webhooks/whatsapp';

async function testWebhookVerification() {
  console.log('\n🧪 Testing Webhook Verification...\n');
  
  if (!webhookToken) {
    console.error('❌ WHATSAPP_WEBHOOK_TOKEN is not set in .env.local');
    console.log('\nPlease add to .env.local:');
    console.log('WHATSAPP_WEBHOOK_TOKEN=your_token_here\n');
    process.exit(1);
  }
  
  console.log('✅ Webhook token found');
  console.log(`📍 Testing endpoint: ${baseUrl}${webhookPath}\n`);
  
  // Test 1: GET request (verification)
  const testChallenge = 'test123';
  const verificationUrl = `${baseUrl}${webhookPath}?hub.mode=subscribe&hub.verify_token=${webhookToken}&hub.challenge=${testChallenge}`;
  
  console.log('Test 1: Webhook Verification (GET)');
  console.log(`URL: ${verificationUrl}\n`);
  
  try {
    const response = await fetch(verificationUrl);
    const text = await response.text();
    
    if (response.ok && text === testChallenge) {
      console.log('✅ Webhook verification test PASSED');
      console.log(`   Response: ${text}\n`);
    } else {
      console.error('❌ Webhook verification test FAILED');
      console.error(`   Status: ${response.status}`);
      console.error(`   Response: ${text}\n`);
    }
  } catch (error) {
    console.error('❌ Error testing webhook verification:');
    console.error(`   ${error.message}\n`);
    console.log('💡 Make sure your dev server is running: npm run dev\n');
  }
  
  // Test 2: POST request (simulate incoming message)
  console.log('Test 2: Webhook POST (simulate message)');
  const testPayload = {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'test-entry-id',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '1234567890',
                phone_number_id: 'test-phone-id'
              },
              messages: [
                {
                  from: '1234567890',
                  id: 'test-message-id',
                  timestamp: Math.floor(Date.now() / 1000).toString(),
                  type: 'text',
                  text: {
                    body: 'Test message from script'
                  }
                }
              ]
            },
            field: 'messages'
          }
        ]
      }
    ]
  };
  
  try {
    const response = await fetch(`${baseUrl}${webhookPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPayload)
    });
    
    const text = await response.text();
    
    if (response.ok) {
      console.log('✅ Webhook POST test PASSED');
      console.log(`   Status: ${response.status}`);
      console.log(`   Response: ${text}\n`);
      console.log('💡 Check your server logs for webhook processing details\n');
    } else {
      console.error('❌ Webhook POST test FAILED');
      console.error(`   Status: ${response.status}`);
      console.error(`   Response: ${text}\n`);
    }
  } catch (error) {
    console.error('❌ Error testing webhook POST:');
    console.error(`   ${error.message}\n`);
  }
  
  console.log('📋 Summary:');
  console.log('   - If GET test passed: Webhook endpoint is accessible');
  console.log('   - If POST test passed: Webhook can process messages');
  console.log('   - Check server logs for detailed processing info\n');
}

testWebhookVerification();


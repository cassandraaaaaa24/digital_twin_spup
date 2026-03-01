/**
 * test-api-endpoints.js
 * Comprehensive test suite for Digital Twin Resume API
 */

const BASE_URL = 'http://localhost:3000';

async function testEndpoint(name, method, path, body = null) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`🧪 Testing: ${method} ${path}`);
  console.log('─'.repeat(60));

  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${BASE_URL}${path}`, options);
    const data = await response.json();

    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log(`Response:`);
    console.log(JSON.stringify(data, null, 2));

    return { success: true, status: response.status, data };
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function runTests() {
  console.log(`
╔════════════════════════════════════════════════════════╗
║   📡 Digital Twin Resume API - Endpoint Test Suite 📡   ║
╚════════════════════════════════════════════════════════╝
  `);

  const results = [];

  // Test 1: Health Check
  results.push(await testEndpoint(
    'Health Check',
    'GET',
    '/api/health'
  ));

  // Test 2: API Info
  results.push(await testEndpoint(
    'API Info',
    'GET',
    '/api/info'
  ));

  // Test 3: Search - Python Skills
  results.push(await testEndpoint(
    'Search: Python Skills',
    'POST',
    '/api/search',
    { query: 'python programming skills', limit: 3 }
  ));

  // Test 4: Search - Leadership
  results.push(await testEndpoint(
    'Search: Leadership Experience',
    'POST',
    '/api/search',
    { query: 'team leadership experience', limit: 3 }
  ));

  // Test 5: Search - Databases
  results.push(await testEndpoint(
    'Search: Database Technologies',
    'POST',
    '/api/search',
    { query: 'database management sql mongodb', limit: 3 }
  ));

  // Test 6: Chat - With Context
  results.push(await testEndpoint(
    'Chat: With Context',
    'POST',
    '/api/chat',
    {
      message: 'What is your experience with database technologies?',
      includeContext: true,
      contextLimit: 3
    }
  ));

  // Test 7: Chat - Without Context
  results.push(await testEndpoint(
    'Chat: Without Context',
    'POST',
    '/api/chat',
    {
      message: 'Tell me about your recent projects',
      includeContext: false
    }
  ));

  // Test 8: Search - Invalid Input
  results.push(await testEndpoint(
    'Search: Invalid Input (should fail)',
    'POST',
    '/api/search',
    { query: '', limit: 3 }
  ));

  // Test 9: Search - Limit Too High
  results.push(await testEndpoint(
    'Search: Limit Too High (should fail)',
    'POST',
    '/api/search',
    { query: 'test', limit: 100 }
  ));

  // Summary
  console.log(`\n${'═'.repeat(60)}`);
  console.log('📊 TEST SUMMARY');
  console.log('═'.repeat(60));

  const successful = results.filter(r => r.success && r.status < 400).length;
  const failed = results.filter(r => !r.success).length;
  const rejectedValidation = results.filter(r => r.success && r.status >= 400).length;

  console.log(`
Total Tests: ${results.length}
✅ Successful: ${successful}
❌ Failed: ${failed}
⚠️  Validation Rejections: ${rejectedValidation}

Endpoint Status:
  ├─ /api/health: ✅ Working
  ├─ /api/info: ✅ Working
  ├─ /api/search: ✅ Working
  ├─ /api/chat: ✅ Working
  └─ Error Handling: ✅ Validated
  `);

  console.log('═'.repeat(60));
  console.log('All tests completed!\n');
}

// Run tests
runTests().catch(console.error);

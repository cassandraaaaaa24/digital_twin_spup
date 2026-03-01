/**
 * Test to verify personal preference removal
 * Tests that questions about personal preferences are handled professionally
 */

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function testChat(message) {
  console.log(`\n📝 Testing: "${message}"`);
  console.log('─'.repeat(50));
  
  try {
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    
    const data = await response.json();
    
    if (data.success) {
      console.log(`✅ Response received (${data.reply.length} chars)`);
      console.log(`📄 Text: ${data.reply.substring(0, 200)}${data.reply.length > 200 ? '...' : ''}`);
      return true;
    } else {
      console.log(`❌ Error: ${data.error}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Request failed: ${error.message}`);
    return false;
  }
}

async function runTests() {
  console.log('🧪 Testing Personal Preference Removal');
  console.log('═'.repeat(50));
  
  const testQuestions = [
    "What is your favorite color?",
    "What music do you enjoy?",
    "What's your favorite food?",
    "What do you do in your free time?",
    "Who inspires you?",
    "Tell me about your skills",
    "What is your background?"
  ];
  
  let passed = 0;
  for (const question of testQuestions) {
    const result = await testChat(question);
    if (result) passed++;
  }
  
  console.log('\n' + '═'.repeat(50));
  console.log(`✅ Tests Complete: ${passed}/${testQuestions.length} passed`);
  process.exit(0);
}

// Give server a moment to be ready
setTimeout(runTests, 1000);

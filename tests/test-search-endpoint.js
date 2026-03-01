/**
 * test-search-endpoint.js
 * Test the /api/search endpoint functionality
 */

const { Index } = require('@upstash/vector');
const dotenv = require('dotenv');

dotenv.config();

async function testSearchEndpoint() {
  console.log('🧪 Testing Search Endpoint with Upstash...\n');
  
  try {
    // Initialize Upstash Index
    const upstashIndex = new Index({
      url: process.env.UPSTASH_VECTOR_REST_URL,
      token: process.env.UPSTASH_VECTOR_REST_TOKEN,
    });

    // Test queries
    const testQueries = [
      'Python programming experience',
      'machine learning projects',
      'team leadership roles',
      'database technologies',
      'cloud platforms AWS'
    ];

    console.log('Test Queries:');
    console.log('═'.repeat(60));

    for (const query of testQueries) {
      console.log(`\n🔍 Query: "${query}"`);
      console.log('─'.repeat(60));

      try {
        const results = await upstashIndex.query({
          data: query,
          topK: 3,
          includeMetadata: true
        });

        if (results.length === 0) {
          console.log('  ⚠️  No results found');
          continue;
        }

        results.forEach((result, idx) => {
          const similarity = (1 - result.score).toFixed(4);
          const category = result.metadata?.category || 'unknown';
          const text = result.metadata?.textPreview || result.id;
          
          console.log(`  ${idx + 1}. [${category}] ${text}`);
          console.log(`     Similarity Score: ${similarity}`);
        });
      } catch (err) {
        console.log(`  ❌ Error: ${err.message}`);
      }
    }

    console.log('\n' + '═'.repeat(60));
    console.log('✅ Search endpoint test completed!\n');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run tests
testSearchEndpoint();

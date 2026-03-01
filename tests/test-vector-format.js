#!/usr/bin/env node

/**
 * Upstash Sparse Vector Format Test
 * Tests different vector format options to find what works
 */

require('dotenv').config();
const { Index } = require("@upstash/vector");

const index = new Index({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

async function testFormats() {
  console.log("🧪 Testing Upstash Sparse Vector Formats\n");

  // Test 1: Format with indices and values as separate arrays
  const format1 = {
    id: "test_format1",
    vector: {
      indices: [10, 25, 50, 100, 250],
      values: [0.8, 0.6, 0.9, 0.4, 0.7]
    },
    metadata: { test: "format1" }
  };

  console.log("Format 1 - Object with indices/values:");
  console.log(JSON.stringify(format1, null, 2));
  try {
    const result = await index.upsert([format1]);
    console.log("✅ SUCCESS\n");
  } catch (error) {
    console.log("❌ FAILED:", error.message.split('\n')[0]);
    console.log("");
  }

  // Test 2: Flat array format
  const format2 = {
    id: "test_format2",
    vector: new Array(1024).fill(0).map((_, i) => i < 100 ? Math.random() * 0.8 : 0),
    metadata: { test: "format2" }
  };

  console.log("Format 2 - Dense Array (1024 dims):");
  console.log(`Vector: Array of 1024 floats (first 5: [${format2.vector.slice(0, 5).join(', ')}])`);
  try {
    const result = await index.upsert([format2]);
    console.log("✅ SUCCESS\n");
  } catch (error) {
    console.log("❌ FAILED:", error.message.split('\n')[0]);
    console.log("");
  }

  // Test 3: Using Upstash REST API directly
  console.log("Format 3 - Checking REST API endpoint directly:");
  try {
    const data = {
      vectors: [{
        id: "test_format3",
        vector: [0.1, 0.2, 0.3, 0.4, 0.5],
        metadata: { test: "format3" }
      }]
    };
    
    const response = await fetch(`${process.env.UPSTASH_VECTOR_REST_URL}/upsert`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.UPSTASH_VECTOR_REST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    if (response.ok) {
      console.log("✅ SUCCESS");
      console.log("Response:", JSON.stringify(result, null, 2));
    } else {
      console.log("❌ FAILED:", result.error || JSON.stringify(result));
    }
  } catch (error) {
    console.log("❌ FAILED:", error.message);
  }
}

testFormats().catch(console.error);

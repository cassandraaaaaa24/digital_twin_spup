#!/usr/bin/env node

/**
 * Upstash REST API Sparse Vector Test
 * Tests direct REST API to find correct sparse vector format
 */

require('dotenv').config();

const url = process.env.UPSTASH_VECTOR_REST_URL;
const token = process.env.UPSTASH_VECTOR_REST_TOKEN;

async function testSparseFormat() {
  console.log("🧪 Testing Upstash REST API Sparse Vector Formats\n");

  // Test Format 1: Sparse vector as encoded string (base64 format)
  console.log("Test 1: Checking Upstash REST API docs format...\n");
  
  const testVectors = [
    {
      id: "test1",
      vector: [0.1, 0.2, 0.3, 0.4, 0.5],  // Can try flat form
      metadata: { test: "simple" }
    },
    {
      id: "test2", 
      vector: "AQAAAAAEAAAAA/8f/4AAAAA=",  // Base64 encoded sparse
      metadata: { test: "encoded" }
    }
  ];

  // Try upserting with direct REST API
  for (let i = 0; i < testVectors.length; i++) {
    const doc = testVectors[i];
    console.log(`Attempt ${i + 1}: ID: ${doc.id}`);
    
    try {
      const response = await fetch(`${url}/upsert`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          vectors: [doc]
        })
      });

      const text = await response.text();
      const result = (() => {
        try { return JSON.parse(text); } catch { return { raw: text }; }
      })();

      console.log(`Status: ${response.status}`);
      console.log(`Response: ${JSON.stringify(result, null, 2)}`);
      console.log("");
    } catch (error) {
      console.log(`Error: ${error.message}\n`);
    }
  }

  // Try a info request
  console.log("\nChecking index info:");
  try {
    const response = await fetch(`${url}/info`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const result = await response.json();
    console.log("Index Info:", JSON.stringify(result, null, 2));
  } catch (error) {
    console.log("Error:", error.message);
  }
}

testSparseFormat().catch(console.error);

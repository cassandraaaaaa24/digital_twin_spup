#!/usr/bin/env node

/**
 * Upstash Vector Upload Script
 * Extracts all resume sections and uploads them to Upstash Vector
 * 
 * Usage:
 *   node vector-upload.js
 * 
 * Environment Variables Required:
 *   UPSTASH_VECTOR_REST_URL - Upstash Index URL
 *   UPSTASH_VECTOR_REST_TOKEN - Upstash API Token
 */

const { Index } = require("@upstash/vector");
const { extractResumeSections, generateSparseVector, getExtractionStats } = require("./embeddings");
const { resumeData } = require("./data");
require("dotenv").config();

// Validate environment variables
if (!process.env.UPSTASH_VECTOR_REST_URL || !process.env.UPSTASH_VECTOR_REST_TOKEN) {
  console.error("❌ Error: UPSTASH_VECTOR_REST_URL and UPSTASH_VECTOR_REST_TOKEN must be set in .env");
  process.exit(1);
}

// Initialize Upstash Index
const index = new Index({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

/**
 * Upload vectors to Upstash in batches
 */
async function uploadVectorsToUpstash() {
  console.log("🚀 Starting Upstash Vector Upload Process\n");

  try {
    // Step 1: Extract sections
    console.log("📋 Step 1: Extracting resume sections...");
    const sections = extractResumeSections(resumeData);
    console.log(`✅ Extracted ${sections.length} sections\n`);

    // Display extraction stats
    const stats = getExtractionStats(resumeData);
    console.log("📊 Section Breakdown:");
    Object.entries(stats.byCategory).forEach(([category, count]) => {
      console.log(`   - ${category}: ${count} sections`);
    });
    console.log();

    // Step 2: Prepare documents with text (let Upstash generate embeddings)
    console.log("📦 Step 2: Preparing documents for Upstash...");
    const documents = sections.map((section, idx) => {
      if ((idx + 1) % 20 === 0) {
        process.stdout.write(`   Prepared ${idx + 1}/${sections.length} documents...\r`);
      }
      
      // For HYBRID indexes with BGE embeddings, use data field with text
      return {
        id: section.id,
        data: section.text,  // Let Upstash generate dense embeddings from text
        metadata: {
          category: section.category,
          textPreview: section.textPreview,
          source: "resume",
          dateAdded: new Date().toISOString(),
          version: "1.0"
        }
      };
    });
    console.log(`✅ Prepared ${documents.length} documents\n`);

    // Step 3: Batch upload to Upstash
    console.log("📤 Step 3: Uploading vectors to Upstash...\n");
    const batchSize = 25; // Optimal batch size for Upstash
    let successCount = 0;
    let failureCount = 0;
    const failedBatches = [];

    for (let i = 0; i < documents.length; i += batchSize) {
      const batchNum = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(documents.length / batchSize);
      const batch = documents.slice(i, i + batchSize);

      try {
        // Upload batch
        const response = await index.upsert(batch);
        successCount += batch.length;
        
        // Calculate progress
        const progress = Math.round((i + batch.length) / documents.length * 100);
        console.log(
          `   Batch ${batchNum}/${totalBatches} (${batch.length} vectors) ✅ | Progress: ${progress}%`
        );
      } catch (error) {
        failureCount += batch.length;
        failedBatches.push({ batchNum, error: error.message });
        console.log(
          `   Batch ${batchNum}/${totalBatches} ❌ | Error: ${error.message}`
        );
      }

      // Small delay between batches
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log();

    // Step 4: Verify upload
    console.log("✅ Step 4: Verifying upload...");
    try {
      // Try a simple query to verify index is working
      const testResults = await index.query({
        vector: generateSparseVector("information technology"),
        topK: 1,
        includeMetadata: true
      });
      
      if (testResults && testResults.length > 0) {
        console.log(`✅ Index query successful - found sample result: "${testResults[0].metadata.textPreview}"\n`);
      }
    } catch (error) {
      console.log(`⚠️  Index query test failed: ${error.message}\n`);
    }

    // Summary Report
    console.log("=" .repeat(60));
    console.log("📊 UPLOAD SUMMARY REPORT");
    console.log("=" .repeat(60));
    console.log(`Total Sections Extracted:  ${sections.length}`);
    console.log(`Total Vectors Generated:   ${documents.length}`);
    console.log(`Successful Uploads:        ${successCount} ✅`);
    console.log(`Failed Uploads:            ${failureCount} ❌`);
    console.log(`Success Rate:              ${Math.round((successCount / documents.length) * 100)}%`);
    console.log("=" .repeat(60));

    if (failureCount === 0) {
      console.log("\n🎉 SUCCESS! All vectors uploaded to Upstash!\n");
      console.log("Next Steps:");
      console.log("1. Implement /api/search endpoint in server.js");
      console.log("2. Test search functionality");
      console.log("3. Integrate search with /api/chat");
      console.log("4. Run comprehensive tests");
      return true;
    } else {
      console.log(`\n⚠️  Upload completed with ${failureCount} failures.\n`);
      if (failedBatches.length > 0) {
        console.log("Failed Batches:");
        failedBatches.forEach(({ batchNum, error }) => {
          console.log(`  - Batch ${batchNum}: ${error}`);
        });
      }
      return false;
    }
  } catch (error) {
    console.error("❌ Fatal Error:", error.message);
    console.error(error);
    process.exit(1);
  }
}

/**
 * Query test after upload
 */
async function testSearchQueries() {
  console.log("\n🧪 Running sample search queries...\n");

  const testQueries = [
    { query: "python programming", category: "skills_languages" },
    { query: "certifications credentials awards", category: "certifications" },
    { query: "workshops conferences events", category: "events" },
    { query: "university degree education", category: "education" },
    { query: "professional role organization", category: "affiliations" }
  ];

  for (const { query, category } of testQueries) {
    try {
      const results = await index.query({
        vector: generateSparseVector(query),
        topK: 3,
        includeMetadata: true
      });

      console.log(`Query: "${query}"`);
      console.log(`Results Found: ${results.length}`);
      if (results.length > 0) {
        results.forEach((r, idx) => {
          console.log(`  ${idx + 1}. [${r.metadata.category}] Score: ${r.score.toFixed(3)}`);
          console.log(`     "${r.metadata.textPreview}"`);
        });
      }
      console.log();
    } catch (error) {
      console.log(`Query: "${query}" - Error: ${error.message}\n`);
    }
  }
}

/**
 * Main execution
 */
async function main() {
  const success = await uploadVectorsToUpstash();
  
  if (success) {
    // Optional: Run sample queries
    const runTests = process.argv.includes("--test");
    if (runTests) {
      await testSearchQueries();
    }
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error("Script error:", error);
    process.exit(1);
  });
}

module.exports = { uploadVectorsToUpstash, testSearchQueries };

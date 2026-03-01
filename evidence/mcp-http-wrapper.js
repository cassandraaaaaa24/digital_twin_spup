/**
 * MCP HTTP Wrapper
 * Exposes MCP tools as REST API endpoints for testing via mcp-test.html
 * Runs on port 4000
 */

const express = require('express');
const dotenv = require('dotenv');
const { Index } = require('@upstash/vector');

dotenv.config();

const app = express();
const PORT = process.env.MCP_PORT || 4000;

// Middleware
app.use(express.json());

// Enable CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Initialize Upstash Vector Index
const index = new Index({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

// ========== IMPORT INGEST SERVICE ==========
const IngestService = require('./src/mcp-server/ingest.js');
const ingestService = new IngestService();

// ========== ENDPOINT: Health Check ==========
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'MCP HTTP Wrapper is running',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// ========== ENDPOINT: Search Resume ==========
app.post('/api/search', async (req, res) => {
  try {
    const { query, limit = 5 } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required'
      });
    }

    // Validate limit
    const validLimit = Math.min(Math.max(parseInt(limit), 1), 20);

    console.log(`[SEARCH] Query: "${query}", Limit: ${validLimit}`);

    // Call Upstash search
    const results = await index.query({
      data: query,
      topK: validLimit,
      includeMetadata: true
    });

    const formattedResults = results.map((result, idx) => ({
      rank: idx + 1,
      id: result.id,
      score: result.score,
      metadata: result.metadata,
      text: result.metadata?.text || 'N/A'
    }));

    res.json({
      success: true,
      query,
      resultCount: formattedResults.length,
      limit: validLimit,
      results: formattedResults,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[SEARCH ERROR]', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== ENDPOINT: Query with Context ==========
app.post('/api/context-query', async (req, res) => {
  try {
    const { query, limit = 3, similarityThreshold = 0.5 } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required'
      });
    }

    const validLimit = Math.min(Math.max(parseInt(limit), 1), 20);
    const validThreshold = Math.max(Math.min(parseFloat(similarityThreshold), 1), 0);

    console.log(`[CONTEXT QUERY] Query: "${query}", Threshold: ${validThreshold}, Limit: ${validLimit}`);

    // Search for similar vectors
    const allResults = await index.query({
      data: query,
      topK: validLimit * 2, // Get more to filter by threshold
      includeMetadata: true
    });

    // Filter by similarity threshold
    const filteredResults = allResults
      .filter(r => r.score >= validThreshold)
      .slice(0, validLimit)
      .map((result, idx) => ({
        rank: idx + 1,
        id: result.id,
        similarity: parseFloat(result.score.toFixed(4)),
        category: result.metadata?.category || 'unknown',
        text: result.metadata?.text || 'N/A',
        metadata: result.metadata
      }));

    res.json({
      success: true,
      query,
      threshold: validThreshold,
      resultCount: filteredResults.length,
      results: filteredResults,
      context: filteredResults.map(r => r.text),
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[CONTEXT QUERY ERROR]', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== ENDPOINT: Get Index Stats ==========
app.get('/api/stats', async (req, res) => {
  try {
    console.log('[STATS] Fetching index statistics...');

    const stats = await index.info();

    res.json({
      success: true,
      statistics: {
        vectorCount: stats.vectorCount || 0,
        pendingVectorCount: stats.pendingVectorCount || 0,
        indexDimension: stats.indexDimension || 1024,
        similarityFunction: stats.similarityFunction || 'COSINE',
        indexType: stats.indexType || 'HYBRID',
        denseModel: 'BGE_LARGE_EN_V1_5',
        sparseModel: 'BM25',
        createdAt: stats.createdAt || new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[STATS ERROR]', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== ENDPOINT: Ingest Resume ==========
app.post('/api/ingest', async (req, res) => {
  try {
    const { resumeData, batchSize = 25 } = req.body;

    if (!resumeData) {
      return res.status(400).json({
        success: false,
        error: 'resumeData parameter is required'
      });
    }

    console.log('[INGEST] Starting resume data ingestion...');

    // Use IngestService to process data
    const result = await ingestService.ingestResumeData(resumeData, {
      batchSize: Math.min(Math.max(parseInt(batchSize), 1), 100),
      verbose: true
    });

    res.json({
      success: true,
      message: 'Resume data ingested successfully',
      successfulUploads: result.successfulUploads || 0,
      failedUploads: result.failedUploads || 0,
      totalProcessed: result.totalProcessed || 0,
      batchSize: batchSize,
      details: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[INGEST ERROR]', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== ENDPOINT: Generic Tool Caller ==========
app.post('/api/tool', async (req, res) => {
  try {
    const { tool, args = {} } = req.body;

    if (!tool) {
      return res.status(400).json({
        success: false,
        error: 'tool parameter is required'
      });
    }

    console.log(`[TOOL] Calling tool: ${tool}`, args);

    let result;

    switch (tool) {
      case 'search_resume':
        const searchRes = await index.query({
          data: args.query,
          topK: Math.min(args.limit || 5, 20),
          includeMetadata: true
        });
        result = {
          success: true,
          tool: 'search_resume',
          resultCount: searchRes.length,
          results: searchRes.map((r, i) => ({
            rank: i + 1,
            id: r.id,
            score: r.score,
            metadata: r.metadata
          }))
        };
        break;

      case 'query_with_context':
        const contextRes = await index.query({
          data: args.query,
          topK: (args.limit || 3) * 2,
          includeMetadata: true
        });
        const filtered = contextRes
          .filter(r => r.score >= (args.similarityThreshold || 0.5))
          .slice(0, args.limit || 3);
        result = {
          success: true,
          tool: 'query_with_context',
          resultCount: filtered.length,
          results: filtered.map((r, i) => ({
            rank: i + 1,
            similarity: parseFloat(r.score.toFixed(4)),
            metadata: r.metadata
          }))
        };
        break;

      case 'get_index_stats':
        const stats = await index.info();
        result = {
          success: true,
          tool: 'get_index_stats',
          stats: {
            vectorCount: stats.vectorCount,
            dimension: stats.indexDimension,
            similarityFunction: stats.similarityFunction
          }
        };
        break;

      case 'ingest_resume':
        const ingestResult = await ingestService.ingestResumeData(args.resumeData, {
          batchSize: args.batchSize || 25
        });
        result = {
          success: true,
          tool: 'ingest_resume',
          successfulUploads: ingestResult.successfulUploads,
          failedUploads: ingestResult.failedUploads
        };
        break;

      default:
        return res.status(400).json({
          success: false,
          error: `Unknown tool: ${tool}`
        });
    }

    res.json({
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[TOOL ERROR]', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== STARTUP ==========
app.listen(PORT, () => {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║   MCP HTTP Wrapper Started              ║');
  console.log(`║   Port: ${PORT}                                 ║`);
  console.log(`║   URL: http://localhost:${PORT}             ║`);
  console.log('║   Test Interface: /mcp-test.html        ║');
  console.log('╚════════════════════════════════════════╝\n');

  console.log('Available Endpoints:');
  console.log(`  GET  http://localhost:${PORT}/health`);
  console.log(`  POST http://localhost:${PORT}/api/search`);
  console.log(`  POST http://localhost:${PORT}/api/context-query`);
  console.log(`  GET  http://localhost:${PORT}/api/stats`);
  console.log(`  POST http://localhost:${PORT}/api/ingest`);
  console.log(`  POST http://localhost:${PORT}/api/tool`);
  console.log('');
});

module.exports = app;

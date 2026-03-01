/**
 * server.js
 * MCP (Model Context Protocol) Server
 * Provides tools for resume search, ingestion, and chat
 */

const dotenv = require('dotenv');
const { Index } = require('@upstash/vector');
const IngestService = require('./ingest.js');

dotenv.config();

// =====================================================
// CONFIGURATION
// =====================================================

const PORT = process.env.MCP_PORT || 4000;
const UPSTASH_URL = process.env.UPSTASH_VECTOR_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_VECTOR_REST_TOKEN;

// Initialize Upstash Index
const upstashIndex = new Index({
  url: UPSTASH_URL,
  token: UPSTASH_TOKEN,
});

// =====================================================
// MCP TOOL DEFINITIONS
// =====================================================

const TOOLS = {
  search_resume: {
    name: 'search_resume',
    description: 'Search the resume for relevant information using semantic search',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query (e.g., "python skills", "leadership experience")'
        },
        limit: {
          type: 'number',
          description: 'Maximum results to return (default: 5, max: 20)',
          default: 5
        }
      },
      required: ['query']
    }
  },

  ingest_resume: {
    name: 'ingest_resume',
    description: 'Ingest resume data into the vector database',
    inputSchema: {
      type: 'object',
      properties: {
        resumeData: {
          type: 'object',
          description: 'The complete resume data object'
        },
        batchSize: {
          type: 'number',
          description: 'Number of documents per batch (default: 25)',
          default: 25
        }
      },
      required: ['resumeData']
    }
  },

  get_index_stats: {
    name: 'get_index_stats',
    description: 'Get statistics about the resume vector index',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  query_with_context: {
    name: 'query_with_context',
    description: 'Query the resume and get detailed context about results',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query'
        },
        limit: {
          type: 'number',
          description: 'Number of results (default: 3)',
          default: 3
        },
        similarityThreshold: {
          type: 'number',
          description: 'Minimum similarity score (0-1, default: 0.5)',
          default: 0.5
        }
      },
      required: ['query']
    }
  }
};

// =====================================================
// TOOL IMPLEMENTATIONS
// =====================================================

async function searchResume(query, limit = 5) {
  try {
    if (!query || typeof query !== 'string') {
      throw new Error('Query must be a non-empty string');
    }

    if (limit > 20) {
      throw new Error('Limit cannot exceed 20');
    }

    console.log(`🔍 Searching for: "${query}" (limit: ${limit})`);

    const results = await upstashIndex.query({
      data: query,
      topK: limit,
      includeMetadata: true
    });

    const formatted = results.map((result, idx) => ({
      rank: idx + 1,
      id: result.id,
      category: result.metadata?.category || 'unknown',
      content: result.metadata?.textPreview || result.id,
      similarity: (1 - result.score).toFixed(4)
    }));

    console.log(`✅ Found ${formatted.length} results`);

    return {
      success: true,
      query,
      resultCount: formatted.length,
      results: formatted,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('❌ Search error:', error.message);
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

async function ingestResume(resumeData, batchSize = 25) {
  try {
    if (!resumeData || typeof resumeData !== 'object') {
      throw new Error('resumeData must be a valid object');
    }

    console.log('📥 Starting ingestion...');

    const result = await IngestService.ingestResumeData(resumeData, {
      batchSize,
      verbose: true
    });

    return result;
  } catch (error) {
    console.error('❌ Ingest error:', error.message);
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

async function getIndexStats() {
  try {
    console.log('📊 Fetching index statistics...');

    const result = await IngestService.getIndexStats();

    return result;
  } catch (error) {
    console.error('❌ Stats error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

async function queryWithContext(query, limit = 3, similarityThreshold = 0.5) {
  try {
    if (!query || typeof query !== 'string') {
      throw new Error('Query must be a non-empty string');
    }

    console.log(
      `🔎 Querying with context: "${query}" (threshold: ${similarityThreshold})`
    );

    const results = await upstashIndex.query({
      data: query,
      topK: limit,
      includeMetadata: true
    });

    const filtered = results
      .filter(r => (1 - r.score) >= similarityThreshold)
      .map((result, idx) => ({
        rank: idx + 1,
        id: result.id,
        category: result.metadata?.category || 'unknown',
        content: result.metadata?.textPreview || result.id,
        similarity: (1 - result.score).toFixed(4),
        metadata: result.metadata
      }));

    console.log(`✅ Found ${filtered.length} relevant results`);

    return {
      success: true,
      query,
      threshold: similarityThreshold,
      resultCount: filtered.length,
      results: filtered,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('❌ Query error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// =====================================================
// TOOL DISPATCH
// =====================================================

async function processTool(name, args) {
  console.log(`\n📍 Processing tool: ${name}`);
  console.log(`   Args: ${JSON.stringify(args)}`);

  switch (name) {
    case 'search_resume':
      return await searchResume(args.query, args.limit);

    case 'ingest_resume':
      return await ingestResume(args.resumeData, args.batchSize);

    case 'get_index_stats':
      return await getIndexStats();

    case 'query_with_context':
      return await queryWithContext(args.query, args.limit, args.similarityThreshold);

    default:
      return {
        success: false,
        error: `Unknown tool: ${name}`
      };
  }
}

// =====================================================
// MCP SERVER IMPLEMENTATION
// =====================================================

class MCPServer {
  constructor() {
    this.tools = TOOLS;
  }

  /**
   * Get available tools
   */
  getToolsList() {
    return Object.values(this.tools).map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema
    }));
  }

  /**
   * Handle tool call
   */
  async callTool(name, args) {
    const tool = this.tools[name];

    if (!tool) {
      return {
        success: false,
        error: `Tool not found: ${name}`
      };
    }

    return await processTool(name, args);
  }

  /**
   * Start MCP server
   */
  start() {
    console.log(`
╔════════════════════════════════════════════════════╗
║         🚀 MCP Server Started 🚀                   ║
╚════════════════════════════════════════════════════╝

Server Configuration:
  ├─ Port: ${PORT}
  ├─ Upstash: ${UPSTASH_URL ? '✅ Connected' : '❌ Not configured'}
  └─ Status: Ready for tool calls

Available Tools:
${this.getToolsList()
  .map(tool => `  ├─ ${tool.name}: ${tool.description}`)
  .join('\n')}

Endpoints:
  POST /tools/list          - List available tools
  POST /tools/call          - Call a tool with arguments

Ready to process tool calls...
    `);
  }
}

// =====================================================
// INITIALIZATION & EXPORT
// =====================================================

const mcpServer = new MCPServer();

// If running directly as script
if (require.main === module) {
  mcpServer.start();

  // Example: Keep server alive
  console.log('\nServer is running. Press Ctrl+C to exit.\n');
}

module.exports = {
  MCPServer,
  mcpServer,
  TOOLS,
  processTool,
  searchResume,
  ingestResume,
  getIndexStats,
  queryWithContext
};

// Load environment variables FIRST - before any other imports
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const path = require('path');
const { Index } = require('@upstash/vector');
const ChatService = require('./chat-service');
const InterviewService = require('./interview-service');

// =====================================================
// CONFIGURATION
// =====================================================
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Initialize Upstash Vector Index
const upstashIndex = new Index({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

// =====================================================
// EXPRESS APP SETUP
// =====================================================
const app = express();

// Middleware
app.use(express.json());
app.use(express.static('public'));
app.use(express.static('.'));  // Serve root directory files (data.js, etc)

// Enable CORS for all origins
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// For serving index.html in development
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve interview simulator page
app.get('/interview', (req, res) => {
  res.sendFile(path.join(__dirname, 'interview.html'));
});

// =====================================================
// API ROUTES: SEARCH ENDPOINT
// =====================================================

/**
 * POST /api/search
 * Search resume for relevant sections based on query
 * 
 * Request:
 *   { "query": "string", "limit": number (optional, default 5) }
 * 
 * Response:
 *   {
 *     "success": true,
 *     "results": [
 *       {
 *         "id": "string",
 *         "category": "string",
 *         "text": "string",
 *         "score": number,
 *         "metadata": { ... }
 *       }
 *     ],
 *     "query": "string",
 *     "timestamp": "ISO 8601"
 *   }
 */
app.post('/api/search', async (req, res) => {
  try {
    const { query, limit = 5 } = req.body;

    // Validate input
    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query is required and must be a string',
        timestamp: new Date().toISOString()
      });
    }

    if (query.length > 500) {
      return res.status(400).json({
        success: false,
        error: 'Query too long (max 500 characters)',
        timestamp: new Date().toISOString()
      });
    }

    if (limit > 20) {
      return res.status(400).json({
        success: false,
        error: 'Limit too high (max 20 results)',
        timestamp: new Date().toISOString()
      });
    }

    console.log(`🔍 Search query: "${query}" (limit: ${limit})`);

    // Query Upstash Vector Index
    const searchResults = await upstashIndex.query({
      data: query,  // Upstash will embed this text using BGE model
      topK: limit,
      includeMetadata: true
    });

    // Format results
    const formattedResults = searchResults.map((result, index) => ({
      id: result.id,
      category: result.metadata?.category || 'unknown',
      text: result.metadata?.textPreview || result.id,
      score: (1 - result.score).toFixed(4),  // Convert distance to similarity score
      rank: index + 1,
      metadata: result.metadata
    }));

    console.log(`✅ Search returned ${formattedResults.length} results`);

    res.json({
      success: true,
      query,
      results: formattedResults,
      resultCount: formattedResults.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Search error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Search failed: ' + error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// =====================================================
// API ROUTES: CHAT ENDPOINT (WITH CONTEXT)
// =====================================================

/**
 * POST /api/chat
 * Chat with resume feedback using optional context from search
 * 
 * Request:
 *   { 
 *     "message": "string",
 *     "includeContext": boolean (optional, default true),
 *     "contextLimit": number (optional, default 3)
 *   }
 * 
 * Response:
 *   {
 *     "success": true,
 *     "reply": "string",
 *     "context": [ ... ] (if includeContext=true),
 *     "timestamp": "ISO 8601"
 *   }
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { 
      message, 
      includeContext = true, 
      contextLimit = 3 
    } = req.body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Message is required',
        timestamp: new Date().toISOString()
      });
    }

    console.log(`💬 Chat message: "${message.substring(0, 50)}..."`);

    let resumeContext = null;

    // Optional: Search resume for relevant context
    if (includeContext) {
      try {
        const searchResults = await upstashIndex.query({
          data: message,
          topK: contextLimit,
          includeMetadata: true
        });

        resumeContext = searchResults
          .filter(r => {
            // Filter by similarity score - only include relevant results
            const similarity = 1 - r.score;
            return similarity > 0.5;  // Adjust threshold as needed
          })
          .map(r => ({
            category: r.metadata?.category,
            text: r.metadata?.textPreview,
            similarity: (1 - r.score).toFixed(4)
          }));

        console.log(`  → Found ${resumeContext.length} relevant context items`);
      } catch (err) {
        console.warn('⚠️  Context search failed, continuing without context:', err.message);
      }
    }

    // Generate AI-powered response with context
    const reply = await ChatService.generateResponse(message, resumeContext);

    res.json({
      success: true,
      message,
      reply,
      context: includeContext ? resumeContext : null,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Chat error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Chat failed: ' + error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Generate a reply based on message and optional context
 * Integration via ChatService - includes AI API + fallback
 */

// =====================================================
// HEALTH CHECK & INFO ENDPOINTS
// =====================================================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/info', (req, res) => {
  res.json({
    name: 'Digital Twin Resume API',
    version: '1.0.0',
    features: ['search', 'chat'],
    upstash: {
      configured: !!process.env.UPSTASH_VECTOR_REST_URL,
      indexUrl: process.env.UPSTASH_VECTOR_REST_URL ? '***' : 'not configured'
    },
    openai: {
      configured: !!process.env.OPENAI_API_KEY
    },
    timestamp: new Date().toISOString()
  });
});

// =====================================================
// API ROUTES: INTERVIEW SIMULATOR
// =====================================================

/**
 * GET /api/interview/jobs
 * List available jobs for the interview simulator dropdown
 */
app.get('/api/interview/jobs', (req, res) => {
  try {
    const jobs = InterviewService.loadJobs();
    res.json({
      success: true,
      jobs: jobs.map(j => ({ id: j.id, title: j.title, company: j.company })),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Failed to load jobs:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to load jobs: ' + error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * POST /api/interview/start
 * Start a new interview simulation
 * Body: { jobId: "string" } OR { customJob: "string" }
 */
app.post('/api/interview/start', async (req, res) => {
  try {
    const { jobId, customJob } = req.body;

    let jobContent, jobTitle, jobCompany;

    if (customJob && typeof customJob === 'string') {
      // Custom job input
      if (customJob.length > 10000) {
        return res.status(400).json({ success: false, error: 'Custom job description too long (max 10000 chars)' });
      }
      jobContent = customJob;
      jobTitle = 'Custom Job';
      jobCompany = 'Custom';

      // Try to extract title from first line
      const firstLine = customJob.split('\n')[0].replace(/^#+\s*/, '').trim();
      if (firstLine) jobTitle = firstLine;
    } else if (jobId && typeof jobId === 'string') {
      // Load from jobs folder
      const jobs = InterviewService.loadJobs();
      const job = jobs.find(j => j.id === jobId);
      if (!job) {
        return res.status(404).json({ success: false, error: 'Job not found' });
      }
      jobContent = job.content;
      jobTitle = job.title;
      jobCompany = job.company;
    } else {
      return res.status(400).json({ success: false, error: 'Provide jobId or customJob' });
    }

    // Search function that queries Upstash for resume context
    const searchFn = async (query) => {
      try {
        const results = await upstashIndex.query({
          data: query,
          topK: 5,
          includeMetadata: true
        });
        return results
          .filter(r => (1 - r.score) > 0.5)
          .map(r => ({
            category: r.metadata?.category || 'unknown',
            text: r.metadata?.textPreview || r.id
          }));
      } catch {
        return [];
      }
    };

    const session = await InterviewService.runInterview(jobContent, jobTitle, jobCompany, searchFn);

    res.json({ success: true, session, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('❌ Interview error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Interview failed: ' + error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/interview/history
 * Get all past interview sessions
 */
app.get('/api/interview/history', (req, res) => {
  try {
    const history = InterviewService.loadHistory();
    res.json({ success: true, history, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to load history: ' + error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// =====================================================
// ERROR HANDLING
// =====================================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: NODE_ENV === 'development' ? err.message : 'An error occurred',
    timestamp: new Date().toISOString()
  });
});

// =====================================================
// SERVER STARTUP
// =====================================================

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║       🚀 Digital Twin Resume API Started 🚀            ║
╚════════════════════════════════════════════════════════╝

Server Information:
  ├─ URL: http://localhost:${PORT}
  ├─ Environment: ${NODE_ENV}
  ├─ Upstash Vector: ${process.env.UPSTASH_VECTOR_REST_URL ? '✅ Connected' : '❌ Not configured'}
  └─ Chat Service: ${process.env.OPENAI_API_KEY ? '✅ OpenAI Configured' : process.env.GROQ_API_KEY ? '✅ Groq Configured' : '⚠️  Using Fallback (rule-based)'}

Available Endpoints:
  ├─ GET  /                    - Serve index.html
  ├─ GET  /interview           - Interview simulator
  ├─ GET  /api/health          - Health check
  ├─ GET  /api/info            - API information
  ├─ POST /api/search          - Search resume sections
  ├─ POST /api/chat            - Chat with AI context
  ├─ GET  /api/interview/jobs  - List available jobs
  ├─ POST /api/interview/start - Start interview simulation
  └─ GET  /api/interview/history - View past interviews

Quick Test:
  curl -X POST http://localhost:${PORT}/api/search \\
    -H "Content-Type: application/json" \\
    -d '{"query":"python skills","limit":3}'

  curl -X POST http://localhost:${PORT}/api/chat \\
    -H "Content-Type: application/json" \\
    -d '{"message":"Tell me about your experience","includeContext":true}'

Press Ctrl+C to stop the server
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;

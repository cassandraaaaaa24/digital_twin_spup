# Digital Twin Resume

A modern, interactive web-based resume that replaces static PDF files with a dynamic, AI-powered experience. This project transforms traditional resume presentations into a fully functional single-page application with semantic search, AI chat powered by vector context, and responsive design.

## 🎯 Project Overview

**Digital Twin Resume** is a full-stack web application designed to showcase professional experience, education, certifications, and affiliations in an interactive format. Unlike static PDF resumes, this dynamic platform allows visitors to navigate content through an intuitive chat interface, ask questions and receive AI-generated answers grounded in actual resume data via semantic vector search, and enjoy smooth animations and transitions.

The application combines a lightweight frontend with a Node.js/Express backend, Upstash Vector DB for semantic search across 115+ resume sections, and Groq/OpenAI AI providers for intelligent, context-aware responses.

## ✨ Key Features

- **AI-Powered Chat**: Groq or OpenAI-powered chatbot with vector context injection for accurate, detailed answers about your background
- **Semantic Search**: 115+ resume sections indexed in Upstash Vector DB with 0.96+ relevance scores
- **Context-Aware Responses**: AI answers grounded in actual resume data — lists specific certifications, skills, and experiences
- **Single-Page Application (SPA)**: Smooth navigation without page reloads
- **Chat Interface**: Message persistence via localStorage, quick-link preset queries, context toggle
- **Responsive Design**: Fully responsive layout with breakpoints at 880px and 768px
- **Smooth Animations**: Professional transitions, slide-in messages, and loading indicators
- **Fallback System**: Rule-based responses when AI provider is unavailable

## 🛠️ Technology Stack

- **Frontend**
  - HTML5: Semantic markup and structure (850+ lines SPA with embedded CSS/JS)
  - CSS3: Responsive styles with media queries, animations, gradient UI
  - Vanilla JavaScript: Chat interaction, search, message persistence

- **Backend**
  - Node.js: JavaScript runtime
  - Express.js 4.18.2: Web application framework
  - dotenv 16.6.1: Environment variable management

- **AI Providers**
  - Groq SDK 0.37.0 (primary): 3-model fallback chain (mixtral-8x7b → llama-3.1-70b → llama-3.1-8b-instant)
  - OpenAI SDK 4.28.0 (alternative): GPT-powered chat responses

- **Vector Database**
  - Upstash Vector: HYBRID index (BGE + BM25), 1024-dimensional embeddings
  - 115+ resume sections indexed with semantic search
  - Average similarity score: 0.96+

## 📁 Project Structure

```
digital_twin_spup/
│
├── index.html                 # Frontend SPA (850+ lines, chat UI + search)
├── data.js                    # Resume data object (personal, education, certs, events, affiliations)
├── server.js                  # Express.js API server (4 endpoints)
├── chat-service.js            # AI response generator (OpenAI/Groq + fallback)
├── embeddings.js              # Vector extraction pipeline (110 sections from data.js)
├── vector-upload.js           # Batch upload orchestrator (5 batches × 25 docs)
│
├── package.json               # Dependencies & npm scripts
├── package-lock.json          # Lock file for reproducible installs
├── .env.example               # Template for environment variables
├── .gitignore                 # Excludes node_modules/, .env files
│
├── tests/                     # Test suite
│   ├── test-api-endpoints.js  # Comprehensive endpoint tests (9 tests)
│   ├── test-complete-system.js# End-to-end system test (15 tests)
│   ├── test-search-endpoint.js# Search verification (5 queries)
│   ├── test-vector-format.js  # Vector format testing
│   └── test-rest-api.js       # REST API investigation
│
├── test-chat.js               # Chat service tests
├── test-personal-removal.js   # Personal info removal verification
│
├── jobs/                      # Job listing files
│   ├── 01_junior_software_engineer_likha_it.md
│   ├── 02_operations_support_specialist_doxa_talent.md
│   ├── 03_qa_tester_platserv_ph.md
│   ├── 04_service_desk_it_support_hcl_technologies.md
│   └── 05_systems_administrator_teamspan.md
│
├── docs/
│   └── prd.md                 # Product Requirements Document
│
├── agents.md                  # Architecture & Technical Conventions
├── PROGRESS.md                # Implementation progress report
├── IMPLEMENTATION_GUIDE.md    # Complete implementation guide
├── PHASE5_FRONTEND.md         # Frontend implementation details
├── QUICK_REFERENCE.md         # Quick reference commands
├── UPSTASH_IMPLEMENTATION_PLAN.md  # Vector DB implementation plan
├── UPSTASH_QUICK_REFERENCE.md      # Upstash quick reference
│
├── evidence/                  # MCP HTTP wrapper & test files
├── src/                       # Source utilities
│
├── public/
│   └── assets/
│       └── images/
│           └── Antonio_Pic.png  # Profile picture
│
└── README.md                  # This file
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- A **Groq API key** (primary) OR **OpenAI API key** (for chat functionality)
- **Upstash Vector** account with REST URL and token (for semantic search)

### Installation

1. **Clone or download the repository**
   ```bash
   cd digital_twin_spup
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env and add your keys:
   # GROQ_API_KEY=gsk_...your-key-here          (primary AI provider)
   # OPENAI_API_KEY=sk-...your-key-here          (alternative AI provider)
   # UPSTASH_VECTOR_REST_URL=https://...         (vector database)
   # UPSTASH_VECTOR_REST_TOKEN=your-token-here   (vector database)
   ```

4. **Upload vectors (first time only)**
   ```bash
   node vector-upload.js
   # Uploads 110+ resume sections to Upstash Vector DB
   ```

5. **Start the server**
   ```bash
   npm start
   ```

6. **Open in your browser**
   ```
   http://localhost:3000
   ```

## 📋 Configuration

### Environment Variables (.env)

Create a `.env` file at the project root with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Upstash Vector Database (required for semantic search)
UPSTASH_VECTOR_REST_URL=https://your-index-url.upstash.io
UPSTASH_VECTOR_REST_TOKEN=your-upstash-token-here

# AI Provider - choose one (Groq is primary)
GROQ_API_KEY=gsk_...your-key-here

# OR OpenAI (alternative)
OPENAI_API_KEY=sk-...your-key-here
```

**Note**: Never commit `.env` to version control. The `.env.example` file serves as a template.

## 🎨 Customization

### Update Your Profile Information

Edit `data.js` to update your resume content:

```javascript
const resumeData = {
  personal: {
    name: "Your Name",
    title: "Your Professional Title",
    email: "your.email@example.com",
    phone: "+1 (XXX) XXX-XXXX",
    location: "City, State"
  },
  education: [ /* your education */ ],
  certifications: [ /* your certifications */ ],
  experience: [ /* your work experience */ ],
  affiliations: [ /* your affiliations */ ]
}
```

### Update Your Profile Picture

1. Replace `public/assets/images/TONG, GAB.png` with your own image
2. Ensure the image is 96x96px (or update `styles.css` accordingly)
3. Update the image filename in `index.html` if necessary

### Modify Styles

All CSS is contained in `styles.css`. Key areas to customize:

- **Color scheme**: Update CSS variables or color declarations
- **Typography**: Modify font families and sizes
- **Responsive breakpoints**: Adjust media queries for 880px and 768px breakpoints
- **Animations**: Customize transition timing and effects

## 🚢 Deployment

### npm Scripts

```bash
# Start the server
npm start

# Start with auto-restart (requires nodemon)
npm run dev

# Upload vectors to Upstash
npm run upload-vectors

# Run tests
npm test

# Test chat service
npm run test:chat

# Test data extraction stats
npm run test:extract
```

### Test Suite

```bash
# Complete end-to-end test (15 tests)
node tests/test-complete-system.js

# API endpoint tests (9 tests)
node tests/test-api-endpoints.js

# Search verification (5 queries)
node tests/test-search-endpoint.js
```

### Deployment Platforms

This application can be deployed to:

- **Vercel**: Node.js runtime support
- **Heroku**: Straightforward Express.js deployment
- **Railway**: Simple git-based deployment
- **Replit**: Full-stack hosting
- **AWS, Azure, Google Cloud**: With appropriate configurations

**Note**: Ensure environment variables are set up on your hosting platform before deploying.

## 💬 Chat Functionality

The integrated chat feature uses Groq (primary) or OpenAI AI with semantic vector search to provide accurate, context-aware responses about your background. The AI retrieves relevant resume sections from Upstash Vector DB and uses them to generate specific, detailed answers.

### How It Works
1. User sends a question via the chat interface
2. Server searches Upstash Vector DB for relevant resume sections (similarity >0.5)
3. Matching context is injected into the AI prompt
4. AI (Groq/OpenAI) generates a response grounded in actual resume data
5. If AI is unavailable, rule-based fallback responses are used

### AI Provider Configuration
- **Groq (primary)**: 3-model fallback chain — mixtral-8x7b-32768 → llama-3.1-70b-versatile → llama-3.1-8b-instant
- **OpenAI (alternative)**: GPT models
- **Fallback**: Rule-based responses when no AI provider is configured

### API Endpoints

#### POST `/api/chat`
Chat with the AI resume assistant.

Request:
```json
{
  "message": "Tell me about your certifications",
  "includeContext": true,
  "contextLimit": 3
}
```

Response:
```json
{
  "success": true,
  "reply": "I have several certifications including...",
  "context": [
    { "category": "certifications", "text": "...", "similarity": "0.9680" }
  ],
  "timestamp": "2026-03-01T08:38:08.284Z"
}
```

#### POST `/api/search`
Semantically search resume content.

Request:
```json
{
  "query": "python programming skills",
  "limit": 3
}
```

Response:
```json
{
  "success": true,
  "query": "python programming skills",
  "results": [
    { "id": "skill_Programming Languages_0", "category": "skills_languages", "text": "Python (Advanced)", "score": "0.9680", "rank": 1 }
  ],
  "resultCount": 3
}
```

#### GET `/api/health`
Health check — returns server status, environment, and timestamp.

#### GET `/api/info`
API information — returns configuration status, version, and feature list.

## 📖 Documentation

For detailed information about this project, refer to:

- **[Product Requirements Document](./docs/prd.md)** - Feature specifications, user stories, and requirements
- **[Architecture & Technical Conventions](./agents.md)** - Technical design, code conventions, and development guidelines

## 🔒 Security Best Practices

1. **Never commit `.env` files** to version control
2. **Rotate API keys regularly** for production deployments
3. **Use environment variables** for all sensitive data
4. **Validate user input** on both client and server
5. **Implement rate limiting** on the `/api/chat` endpoint for production

## 🐛 Troubleshooting

### "Cannot find module" errors
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
npm start
```

### API key not working
- Verify the key is correct in your `.env` file
- Check that the API service is operational
- Ensure your API account has available credits

### Chat feature not responding
- Confirm the server is running (`http://localhost:3000`)
- Check browser console for errors (F12 or right-click → Inspect)
- Verify API key is properly configured
- Review server logs in the terminal

### Styling issues
- Clear browser cache (Ctrl+Shift+Delete or Cmd+Shift+Delete)
- Check media queries are correct for your screen size
- Verify all CSS is in `styles.css`

## 📱 Responsive Design

The application includes responsive breakpoints at:

- **880px**: Tablet and medium screens
- **768px**: Smaller tablets and phones
- Fully fluid below 768px

Test on various devices to ensure optimal viewing experience.

## 🤝 Contributing

For development and modifications:

1. Review [agents.md](./agents.md) for technical conventions
2. Follow the established code structure
3. Test changes across responsive breakpoints
4. Update [docs/prd.md](./docs/prd.md) if feature changes apply


## 📧 Contact

For questions or feedback about this project:
- Email: [tashandaantonio24@gmail.com]


---

**Created**: 2026  
**Last Updated**: June 2026  
**Version**: 2.0.0  
**Status**: All Phases Complete ✅

**Happy networking!** 🚀

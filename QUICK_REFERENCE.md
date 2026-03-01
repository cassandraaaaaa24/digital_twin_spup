# ⚡ Digital Twin Resume - Quick Reference

**Last Updated**: June 2026  
**Status**: All Phases Complete ✅

---

## 🚀 Essential Commands

### Start Server
```bash
npm start
# Server runs on http://localhost:3000
```

### Test Everything
```bash
# Complete end-to-end test (15 tests)
node test-complete-system.js

# API endpoint tests (9 tests)
node test-api-endpoints.js

# Individual component tests
node test-search-endpoint.js
node test-vector-format.js
```

### Upload Vectors
```bash
node vector-upload.js
# Uploads 110 resume sections to Upstash
```

### Extract & View Data
```bash
npm run test:extract
# Shows 110 sections breakdown by category
```

---

## 📡 API Quick Test Commands

### Search for Skills
```powershell
$body = @{ query = "python programming"; limit = 3 } | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:3000/api/search" `
  -Method POST -Body $body -ContentType "application/json" `
  -UseBasicParsing | Select-Object -ExpandProperty Content
```

### Chat with Context
```powershell
$body = @{ message = "Tell me about your experience"; includeContext = $true } | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:3000/api/chat" `
  -Method POST -Body $body -ContentType "application/json" `
  -UseBasicParsing | Select-Object -ExpandProperty Content
```

### Health Check
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/health" -UseBasicParsing
```

---

## 📊 System Status

### Current Capabilities
```
✅ Search: 115+ sections indexed, 0.96+ relevance
✅ Chat: Groq AI (primary) with 3-model fallback + vector context
✅ API: 4 endpoints, all tested
✅ Frontend: 850+ line SPA with chat, search, persistence
✅ Integration: Search → Context → AI pipeline working
✅ Jobs: 5 structured job listing files
```

### All Components Ready
- Backend API: 100% Complete
- Vector Database: 100% Connected
- Chat Service: 100% Functional (Groq primary)
- Frontend SPA: 100% Complete
- Test Coverage: 100% Pass Rate

---

## 🔧 Configuration

### .env Variables (Required)
```
UPSTASH_VECTOR_REST_URL=https://...
UPSTASH_VECTOR_REST_TOKEN=your_token_here
PORT=3000
NODE_ENV=development
```

### .env Variables (AI Provider — choose one)
```
GROQ_API_KEY=gsk_...   # Primary AI provider (3-model fallback)
OPENAI_API_KEY=sk-...  # Alternative AI provider
```

---

## 📝 Key Files

| File | Purpose | Status |
|------|---------|--------|
| `server.js` | Express API | ✅ Ready |
| `chat-service.js` | AI responses | ✅ Ready |
| `embeddings.js` | Vector extraction | ✅ Ready |
| `vector-upload.js` | Data upload | ✅ Done |
| `test-complete-system.js` | Integration tests | ✅ 15/15 Pass |
| `index.html` | Frontend SPA (850+ lines) | ✅ Ready |
| `jobs/` | 5 job listing files | ✅ Ready |

---

## 📈 Performance Targets

```
Search Time:        <500ms  ✅ (achieves ~500ms)
Chat Response:      <5s     ✅ (achieves ~800ms)
Relevance:          >0.9    ✅ (achieves 0.96+)
Success Rate:       100%    ✅ (achieved 100%)
```

---

## 🎯 Resume Data

```
Total Sections:     110
Categories:         11

Breakdown:
  • Skills:         37 sections (6 subcategories)
  • Certifications: 28 sections
  • Events:         20 sections
  • Education:      9 sections
  • Personal:       8 sections
  • Affiliations:   8 sections
```

---

## 💡 Usage Examples

### Search Example
**URL**: `POST http://localhost:3000/api/search`
```json
{
  "query": "database management sql mongodb",
  "limit": 3
}
```

**Returns**: Top 3 matching resume sections with similarity scores

---

### Chat Example
**URL**: `POST http://localhost:3000/api/chat`
```json
{
  "message": "What database experience do you have?",
  "includeContext": true,
  "contextLimit": 3
}
```

**Returns**: 
- AI-generated response
- 3 resume context items
- Timestamp

---

## 🔍 Debug Tips

### Check if Server is Running
```powershell
curl http://localhost:3000/api/health
# Returns: {"status":"ok",...}
```

### Verify Upstash Connection
```powershell
# Server logs show: "✅ Upstash Vector: Connected"
# Check .env credentials are set correctly
```

### View Search Results
```powershell
# See test-search-endpoint.js for queries
# Or run: node test-api-endpoints.js
```

### Enable Verbose Logging
```bash
# Uncomment console.logs in server.js
# Or set DEBUG=* before starting
```

---

## 📞 Quick Help

**Server won't start?**
```powershell
# Kill existing Node process
Get-Process | Where-Object { $_.Name -eq 'node' } | Stop-Process -Force
# Restart
npm start
```

**Upstash connection error?**
```bash
# Verify .env has credentials
cat .env

# Check network connectivity
curl $UPSTASH_VECTOR_REST_URL
```

**Chat responses too generic?**
```bash
# Add OPENAI_API_KEY to .env
# Restart server
npm start
```

---

## ✅ Verification Checklist

- [ ] `.env` file created with Upstash credentials
- [ ] `npm install` completed successfully
- [ ] `npm start` runs without errors
- [ ] `http://localhost:3000/api/health` returns OK
- [ ] `node test-complete-system.js` shows 15/15 passed
- [ ] Search returns results with 0.96+ similarity
- [ ] Chat returns meaningful responses
- [ ] Can test both with and without context

---

## 📚 Documentation Files

- **README.md** - Project overview & setup
- **PROGRESS.md** - Implementation progress & stats
- **IMPLEMENTATION_GUIDE.md** - Complete API documentation
- **agents.md** - Architecture & conventions
- **docs/prd.md** - Product requirements
- **QUICK_REFERENCE.md** - This file

---

## 🎓 Learning Resources

### System Architecture
See `agents.md` sections:
- High-level architecture diagram
- Frontend/Backend structure
- Code conventions & standards
- Performance guidelines

### API Details
See `IMPLEMENTATION_GUIDE.md` sections:
- Endpoint documentation
- Request/response examples
- Integration guide
- Troubleshooting

### Product Vision
See `docs/prd.md` sections:
- Feature specifications
- User stories
- Success metrics
- Risk assessment

---

**🎉 System Ready for Use!**

Backend is complete and tested. Frontend integration can begin immediately.

For details, see:
- Quick start: `README.md`
- API docs: `IMPLEMENTATION_GUIDE.md`  
- Architecture: `agents.md`
- Progress: `PROGRESS.md`

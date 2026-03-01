# Architecture & Technical Conventions
## Digital Twin Resume

**Version**: 1.0.0  
**Last Updated**: March 1, 2026  
**Document Type**: Technical Design & Development Guidelines

---

## 1. System Architecture Overview

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Browser                        │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │  index.html (SPA Entry Point)                        │   │
│  │  ├─ Tab Navigation System                            │   │
│  │  ├─ Resume Content Sections                          │   │
│  │  └─ Chat Interface                                   │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  app.js (Frontend Logic)                             │   │
│  │  ├─ Tab switching & event handling                   │   │
│  │  ├─ Chat interaction management                      │   │
│  │  ├─ DOM manipulation & rendering                     │   │
│  │  └─ Animation control                                │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Data Layer (data.js)                                │   │
│  │  └─ Resume data object (structured content)          │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  styles.css (Presentation)                           │   │
│  │  ├─ Layout & typography                              │   │
│  │  ├─ Responsive breakpoints (880px, 768px)            │   │
│  │  └─ Animations & transitions                         │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
              ↓ HTTP Requests (Fetch API)
┌─────────────────────────────────────────────────────────────┐
│                     Express.js Server                        │
│                    (server.js)                               │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Static File Serving                                 │   │
│  │  └─ Serve index.html, app.js, styles.css, etc.      │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  API Routes                                          │   │
│  │  └─ POST /api/chat → Process chat messages           │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Environment Configuration                           │   │
│  │  ├─ API Keys (.env)                                  │   │
│  │  ├─ Port settings                                    │   │
│  │  └─ Provider selection (OpenAI/Groq)                 │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
              ↓ HTTPS Requests
┌─────────────────────────────────────────────────────────────┐
│               External AI API Providers                      │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  OR  ┌──────────────────────────┐    │
│  │   OpenAI API     │       │  Groq API                │    │
│  │  (GPT Models)    │       │  (LLAMA Models)          │    │
│  └──────────────────┘       └──────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Project Structure Deep Dive

### File Organization

```
digital_twin_resume/
│
├── index.html                 # SPA Entry Point (Single Page Application)
│                              # Contains structure for:
│                              #  - Profile header
│                              #  - Tab navigation
│                              #  - Content containers for each tab
│                              #  - Chat interface
│
├── app.js                     # Frontend Application Logic
│                              # Responsibilities:
│                              #  - Initialize app on page load
│                              #  - Manage tab switching
│                              #  - Handle chat interaction
│                              #  - DOM manipulation
│                              #  - Animation coordination
│
├── data.js                    # Resume Data Object
│                              # Structure:
│                              #  - Personal information
│                              #  - Education history
│                              #  - Work experience
│                              #  - Certifications
│                              #  - Affiliations
│                              # Note: Could be replaced with JSON file
│
├── server.js                  # Express.js Backend Server
│                              # Responsibilities:
│                              #  - Static file serving
│                              #  - API endpoint handling
│                              #  - Environment configuration
│                              #  - Error handling
│
├── styles.css                 # Application Styling
│                              # Contains:
│                              #  - Global styles (650+ lines)
│                              #  - Layout & grid
│                              #  - Typography
│                              #  - Animations & transitions
│                              #  - Media queries
│                              #    * 880px: Tablet breakpoint
│                              #    * 768px: Mobile breakpoint
│                              #  - Component styles
│
├── package.json               # Node.js Dependencies & Scripts
│                              # Includes:
│                              #  - express, dotenv
│                              #  - OpenAI or Groq SDK
│                              #  - npm scripts (start, dev, test)
│
├── package-lock.json          # Dependency Lock File
│                              # Ensures reproducible installs
│
├── .env.example               # Environment Variable Template
│                              # Template for:
│                              #  - OPENAI_API_KEY or GROQ_API_KEY
│                              #  - PORT
│                              #  - NODE_ENV
│
├── .gitignore                 # Git Ignore Rules
│                              # Excludes:
│                              #  - node_modules/
│                              #  - .env (actual keys)
│                              #  - .DS_Store
│                              #  - *.log
│
├── README.md                  # Setup & Usage Documentation
│
├── docs/
│   └── prd.md                 # Product Requirements Document
│
├── agents.md                  # This file (Architecture & Conventions)
│
└── public/
    └── assets/
        └── images/
            └── TONG, GAB.png  # Profile Picture (96x96px)
```

---

## 3. Frontend Architecture

### 3.1 index.html Structure

The HTML is organized into semantic sections:

```html
<body>
  <header>         <!-- Profile & Title -->
  
  <nav>           <!-- Tab Navigation -->
  
  <main>          <!-- Content Sections -->
    <section id="summary">       <!-- Active tab content -->
    <section id="experience">
    <section id="education">
    <section id="certifications">
    <section id="affiliations">
    <section id="chat">         <!-- Chat Interface -->
  
  <footer>        <!-- Footer with metadata -->
</body>
```

### 3.2 app.js Responsibilities

**Module Pattern**: The frontend uses a modular structure with focused functions:

```javascript
// Initialization
initialize()          // Set up event listeners, render initial content

// Tab Management
switchTab(tabName)    // Handle tab switching with animations
renderTab(data)       // Populate tab with content

// Chat Management  
sendMessage()         // Send user message to API
displayMessage()      // Show message in chat UI
handleChatResponse()  // Process API response

// DOM Utilities
updateElement()       // Update specific DOM elements
animateElement()      // Apply animations to elements

// Event Handlers
onTabClick()
onChatSubmit()
onDOMReady()
```

### 3.3 CSS Organization (styles.css)

The CSS file is organized into logical sections (~650+ lines):

```css
/* Reset & Defaults */
* { ... }
html, body { ... }

/* Typography */
h1, h2, h3 { ... }
p, span { ... }

/* Layout & Grid */
body { ... }
header { ... }
main { ... }
nav { ... }

/* Components */
.profile-section { ... }
.tab-container { ... }
.content-section { ... }
.chat-interface { ... }
.message { ... }

/* Animations & Transitions */
@keyframes fadeIn { ... }
@keyframes slideIn { ... }
.fade-in { animation: ... }

/* Responsive Breakpoints */
@media (max-width: 880px) { ... }
@media (max-width: 768px) { ... }

/* Utility Classes */
.active { ... }
.hidden { ... }
.loading { ... }
```

---

## 4. Backend Architecture

### 4.1 server.js Structure

```javascript
// Imports
const express = require('express');
const dotenv = require('dotenv');

// Configuration
dotenv.config();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static('public'));
app.use(express.json());

// Routes
app.get('/', (req, res) => { /* Serve index.html */ });
app.post('/api/chat', (req, res) => { /* Handle chat */ });

// Error Handling
app.use((err, req, res, next) => { /* Error handler */ });

// Server Startup
app.listen(PORT, () => { /* Start listening */ });
```

### 4.2 API Endpoint: /api/chat

**Method**: POST  
**Content-Type**: application/json

**Request**:
```javascript
{
  "message": "String - User's question or message",
  "context": "String - Optional context (e.g., 'resume')"
}
```

**Response (Success)**:
```javascript
{
  "success": true,
  "reply": "String - AI-generated response",
  "timestamp": "ISO 8601 timestamp"
}
```

**Response (Error)**:
```javascript
{
  "success": false,
  "error": "String - Error message",
  "timestamp": "ISO 8601 timestamp"
}
```

### 4.3 API Provider Abstraction

Implement provider selection:

```javascript
// Determine which API to use based on .env
const chatProvider = process.env.OPENAI_API_KEY ? 'openai' : 'groq';

// Abstract API calls through provider-agnostic function
async function getChatResponse(message) {
  if (chatProvider === 'openai') {
    return await openaiChat(message);
  } else {
    return await groqChat(message);
  }
}
```

---

## 5. Data Layer Architecture

### 5.1 data.js Structure

```javascript
const resumeData = {
  personal: {
    name: "String",
    title: "String",
    email: "String",
    phone: "String",
    location: "String",
    profileImage: "String (path)"
  },
  
  summary: {
    headline: "String",
    description: "String"
  },
  
  experience: [
    {
      id: "UUID or index",
      company: "String",
      title: "String",
      startDate: "YYYY-MM",
      endDate: "YYYY-MM or 'Present'",
      description: "String",
      accomplishments: ["String", "String"]
    }
  ],
  
  education: [
    {
      id: "UUID or index",
      school: "String",
      degree: "String",
      field: "String",
      graduationDate: "YYYY-MM",
      details: "String (optional)"
    }
  ],
  
  certifications: [
    {
      id: "UUID or index",
      name: "String",
      issuer: "String",
      date: "YYYY-MM",
      credentialId: "String (optional)",
      credentialUrl: "String (optional)"
    }
  ],
  
  affiliations: [
    {
      id: "UUID or index",
      organization: "String",
      role: "String",
      joinDate: "YYYY-MM"
    }
  ]
};

// Export for use in app.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = resumeData;
}
```

---

## 6. Code Conventions

### 6.1 Naming Conventions

#### JavaScript Variables & Functions
- **camelCase** for variables and functions: `getUserInfo()`, `isActive`
- **UPPER_CASE** for constants: `MAX_RETRIES`, `API_TIMEOUT`
- **Prefix** boolean variables with `is`, `has`, `can`: `isLoading`, `hasError`

```javascript
// Good
const isActive = true;
const tabName = 'experience';
function switchTab(newTab) { }
const MAX_CHAT_LENGTH = 5000;

// Avoid
const active = true;  // Not clear it's boolean
const tbn = 'experience';  // Unclear abbreviation
function switch_tab() { }  // Snake case in JS
```

#### CSS Classes
- **kebab-case** for class names: `profile-section`, `tab-content`
- **Descriptive names** following BEM convention where applicable

```css
/* Good - BEM-inspired */
.profile-section { }
.profile-section__header { }
.profile-section__header--active { }
.tab-content { }
.message--user { }
.message--bot { }

/* Avoid */
.ps { }  /* Too abbreviated */
.profileSection { }  /* Wrong naming convention */
.active-tab { }  /* Less specific */
```

#### HTML IDs & Data Attributes
- **kebab-case** for IDs that reference CSS/JS: `chat-input`, `tab-nav`
- **data-*** attributes for JS hooks: `data-tab-name`, `data-message-id`

```html
<!-- Good -->
<button id="send-message" data-action="send">Send</button>

<!-- Avoid -->
<button id="sendMessage" data-send="true">Send</button>
```

### 6.2 Code Structure

#### JavaScript Functions

**Size**: Keep functions focused and under 50 lines where possible
**Documentation**: Add JSDoc comments for complex functions

```javascript
/**
 * Switches to a specific tab and updates display
 * @param {string} tabName - The name of the tab to switch to
 * @return {boolean} - True if switch was successful
 */
function switchTab(tabName) {
  // Validate input
  if (!tabName || typeof tabName !== 'string') {
    console.error('Invalid tab name');
    return false;
  }
  
  // Implementation...
  return true;
}
```

#### CSS Rules

**Organization**: Group related rules together
**Specificity**: Keep specificity as low as possible (<0.2 specificity ratio)

```css
/* Group 1: Component structure */
.tab-content {
  display: flex;
  justify-content: space-between;
}

/* Group 2: Typography */
.tab-content h2 {
  font-size: 1.5rem;
  font-weight: 600;
}

/* Group 3: Responsive */
@media (max-width: 768px) {
  .tab-content {
    flex-direction: column;
  }
}
```

### 6.3 Comments & Documentation

**When to Comment**:
- Complex logic or algorithms
- Non-obvious naming choices
- Important gotchas or workarounds
- Browser compatibility notes

```javascript
// Good - Explains why
// Fetch messages in reverse chronological order for display
const messages = chatHistory.reverse();

// Avoid - Restates the code
// Set isActive to true
isActive = true;
```

### 6.4 Error Handling

**API Calls**:
```javascript
try {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: userMessage })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  const data = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Unknown error');
  }
  
  return data;
} catch (error) {
  console.error('Chat error:', error);
  displayUserMessage('Sorry, I encountered an error. Please try again.');
}
```

---

## 7. Development Workflow

### 7.1 Local Development Setup

```bash
# 1. Clone/download repository
cd digital_twin_resume

# 2. Install dependencies
npm install

# 3. Create .env file
cp .env.example .env
# Edit .env and add API keys

# 4. Start development server
npm start

# 5. Open browser
# http://localhost:3000
```

### 7.2 Testing During Development

**Manual Testing Checklist**:

- [ ] All tabs switch correctly
- [ ] Tab content displays properly
- [ ] Chat sends/receives messages
- [ ] Responsive design at breakpoints (880px, 768px)
- [ ] No console errors
- [ ] Images load correctly
- [ ] Animations are smooth

**Browser DevTools Testing**:

```javascript
// Test in console
// Check if data is accessible
console.log(resumeData);

// Test tab switching
switchTab('experience');

// Monitor API calls
// Open Network tab in DevTools
```

### 7.3 Performance Optimization

**Techniques**:
- Minimize HTML/CSS/JS where possible
- Use CSS animations instead of JavaScript where possible
- Lazy load images if portfolio section added later
- Cache-bust strategies for deployments

**Monitoring**:
```bash
# Run Lighthouse audit
# Chrome DevTools → Lighthouse → Generate Report
```

---

## 8. Security Best Practices

### 8.1 Environment Variables

**Never**:
- Hardcode API keys in source code
- Commit `.env` files to version control
- Log sensitive information

**Always**:
- Use `.env.example` as a template
- Validate environment variables on startup
- Use `.gitignore` to exclude `.env` files

```javascript
// Good - Check for required env vars
if (!process.env.OPENAI_API_KEY && !process.env.GROQ_API_KEY) {
  console.error('Error: No API key configured');
  process.exit(1);
}
```

### 8.2 Input Validation

**Frontend**:
```javascript
function sanitizeInput(input) {
  return String(input)
    .trim()
    .substring(0, 5000)  // Limit length
    .replace(/[<>]/g, '');  // Remove potential HTML tags
}
```

**Backend**:
```javascript
app.post('/api/chat', (req, res) => {
  const { message } = req.body;
  
  // Validate message
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Invalid message' });
  }
  
  if (message.length > 5000) {
    return res.status(400).json({ error: 'Message too long' });
  }
  
  // Process message...
});
```

### 8.3 CORS Configuration

```javascript
// If needed for cross-origin requests
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true
};

app.use(cors(corsOptions));
```

---

## 9. Responsive Design Specifications

### 9.1 Breakpoints

| Breakpoint | Device Type | Changes |
|-----------|------------|---------|
| 880px | Tablet/iPad Portrait | Adjust column layouts, font sizes |
| 768px | Mobile/Small tablets | Stack to single column, reduce padding |
| <480px | Small phones | Further size reductions, touch-friendly spacing |

### 9.2 Implementation

```css
/* Desktop First Approach */
.container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

/* Tablet breakpoint */
@media (max-width: 880px) {
  .container {
    grid-template-columns: 1fr;
  }
}

/* Mobile breakpoint */
@media (max-width: 768px) {
  .container {
    gap: 1rem;
    padding: 1rem;
  }
}
```

### 9.3 Mobile-First Considerations

- **Touch targets**: Minimum 44px for buttons
- **Font sizes**: Readable without zooming (16px minimum for body text)
- **Spacing**: Adequate padding for mobile viewing (≥1rem)
- **Form inputs**: Appropriate input types (email, tel, etc.)

---

## 10. Performance Guidelines

### 10.1 Load Time Targets

| Metric | Target | Notes |
|--------|--------|-------|
| First Contentful Paint | <1.5s | Initial visual feedback |
| Largest Contentful Paint | <2.5s | Main content visible |
| Time to Interactive | <3.5s | Page fully interactive |
| Chat Response | <5s | User perceives as fast |

### 10.2 Bundle Size

- **HTML**: Keep under 50KB
- **CSS**: Keep under 100KB (650+ lines acceptable)
- **JavaScript**: Keep under 50KB
- **Total**: Target <200KB gzipped

### 10.3 Optimization Strategies

```javascript
// Lazy evaluation
const getData = () => {
  // Only fetch when needed
};

// Event delegation (reduces listeners)
document.addEventListener('click', function(e) {
  if (e.target.matches('.tab')) {
    handleTabClick(e.target);
  }
});

// Debounce resize events
function debounce(func, delay) {
  let timeoutId;
  return function(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

window.addEventListener('resize', debounce(() => {
  updateLayout();
}, 300));
```

---

## 11. Deployment Checklist

Before deploying to production:

- [ ] All environment variables configured
- [ ] API keys verified and working
- [ ] `.env` file NOT committed to repository
- [ ] `.gitignore` includes `node_modules/`, `.env`, logs
- [ ] `package.json` has correct start script
- [ ] CSS media queries tested on all breakpoints
- [ ] Chat functionality tested thoroughly
- [ ] No console errors or warnings
- [ ] Performance audit passed (Lighthouse >85)
- [ ] Accessibility check passed
- [ ] README documentation is complete
- [ ] HTTPS configured on production

---

## 12. Common Patterns & Anti-Patterns

### 12.1 Recommended Patterns

**Event Delegation**:
```javascript
// Good - Single listener
document.addEventListener('click', (e) => {
  if (e.target.matches('.delete-btn')) {
    deleteItem(e.target.dataset.id);
  }
});

// Avoid - Multiple listeners
document.querySelectorAll('.delete-btn').forEach(btn => {
  btn.addEventListener('click', deleteItem);
});
```

**Utility Functions**:
```javascript
// Good - Reusable utility
function show(element) {
  element.style.display = 'block';
}

function hide(element) {
  element.style.display = 'none';
}

// Avoid - Repeated logic
elem1.style.display = 'block';
elem2.style.display = 'block';
elem3.style.display = 'block';
```

### 12.2 Anti-Patterns to Avoid

```javascript
// Avoid - Global variables
var globalData = { };  // Don't use globals

// Avoid - Callback hell
fetch('/api/data')
  .then(r => r.json())
  .then(d => fetch('/api/more'))
  .then(r => r.json())
  // Use async/await instead

// Avoid - Silent failures
try {
  dangerousOperation();
} catch (e) {
  // Don't ignore errors
}
```

---

## 13. Troubleshooting Guide for Developers

### Issue: Chat not responding

**Check**:
1. API key is set in `.env`
2. API service is operational (check status page)
3. Account has available credits
4. Network tab shows request being sent
5. Server logs show any errors

### Issue: Styles not applying

**Check**:
1. Browser cache cleared
2. CSS file linked in HTML
3. CSS selector specificity not too high
4. Media queries are correct
5. Run Lighthouse for CSS coverage

### Issue: Tab switching slow

**Check**:
1. No heavy computations in tab switch function
2. DOM queries are optimized
3. No animation jank (check DevTools Performance tab)
4. JavaScript execution time <16ms per frame

### Issue: Mobile layout broken

**Check**:
1. Meta viewport tag present in HTML
2. Media query breakpoints are correct
3. Font sizes are readable (<16px trigger zoom on mobile)
4. Touch targets are >44px
5. Test on actual mobile device, not just emulation

---

## 14. Future Architecture Considerations

As the project grows, consider:

1. **Migrate to JSON data**: Replace JavaScript object with JSON file for easier updates
2. **Add database**: Store message history/analytics (MongoDB, PostgreSQL)
3. **Implement caching**: Redis for frequently accessed data
4. **Add CI/CD**: GitHub Actions for automated testing/deployment
5. **Monitoring**: Sentry for error tracking, LogRocket for session replay
6. **Multi-provider support**: Load balance between OpenAI/Groq
7. **Separate concerns**: Move to component-based architecture (Web Components or framework)

---

## 15. References & Resources

### Documentation
- [MDN Web Docs](https://developer.mozilla.org/)
- [Express.js Guide](https://expressjs.com/)
- [CSS-Tricks](https://css-tricks.com/)

### APIs
- [OpenAI API Docs](https://platform.openai.com/docs)
- [Groq API Docs](https://console.groq.com/docs)

### Tools
- [Lighthouse Audit](https://developers.google.com/web/tools/lighthouse)
- [Can I Use](https://caniuse.com/)
- [CSS Validator](https://jigsaw.w3.org/css-validator/)

---

**Maintained By**: Development Team  
**Last Updated**: March 1, 2026  
**Version**: 1.0.0

For questions or suggestions about this architecture, refer to the PRD or open a discussion with the development team.

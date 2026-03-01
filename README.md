# Digital Twin Resume

A modern, interactive web-based resume that replaces static PDF files with a dynamic, engaging experience. This project transforms traditional resume presentations into a fully functional single-page application with built-in chat functionality, tabbed navigation, and responsive design.

## 🎯 Project Overview

**Digital Twin Resume** is a full-stack web application designed to showcase professional experience, education, certifications, and affiliations in an interactive format. Unlike static PDF resumes, this dynamic platform allows visitors to navigate content through intuitive tabs, interact through a built-in AI chat interface, and enjoy smooth animations and transitions.

The application combines a lightweight frontend with a Node.js/Express backend, providing both a rich client-side experience and server-side intelligence for processing user interactions.

## ✨ Key Features

- **Single-Page Application (SPA)**: Smooth navigation without page reloads
- **Tabbed Interface**: Organize content across multiple sections (Summary, Experience, Education, Certifications, Affiliations, Chat)
- **Interactive Chat**: AI-powered chatbot powered by OpenAI or Groq API for natural conversation about your background
- **Responsive Design**: Fully responsive layout with breakpoints at 880px and 768px for optimal viewing on all devices
- **Smooth Animations**: Professional transitions and animations for enhanced user experience
- **Dark/Light Friendly**: CSS designed for readability in various viewing contexts
- **Professional Profile**: Integrated profile image and personal information

## 🛠️ Technology Stack

- **Frontend**
  - HTML5: Semantic markup and structure
  - CSS3: Responsive styles (650+ lines) with media queries
  - Vanilla JavaScript: Lightweight, dependency-free client logic

- **Backend**
  - Node.js: JavaScript runtime
  - Express.js: Web application framework
  - Environment variables: Secure API key management

- **APIs**
  - OpenAI API (optional): GPT-powered chat responses
  - Groq API (optional): Alternative AI inference engine

## 📁 Project Structure

```
digital_twin_resume/
├── index.html              # Main HTML (single-page entry point)
├── styles.css              # All CSS (650+ lines, responsive breakpoints at 880px, 768px)
├── app.js                  # Frontend logic (tabs, chat, animations)
├── data.js                 # Resume data object (personal, education, certs, events, affiliations)
├── server.js               # Express server (static serving, /api/chat endpoint)
├── package.json            # Dependencies & npm scripts
├── package-lock.json       # Lock file for reproducible installs
├── .env.example            # Template for environment variables
├── .gitignore              # Excludes node_modules/, .env files
├── README.md               # Setup instructions (this file)
├── docs/
│   └── prd.md              # Product Requirements Document
├── agents.md               # Architecture & Technical Conventions
└── public/
    └── assets/
        └── images/
            └── Antonio_Pic.png    # Profile picture (96x96px)
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- An **OpenAI API key** OR **Groq API key** (for chat functionality)

### Installation

1. **Clone or download the repository**
   ```bash
   cd digital_twin_resume
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env and add your API keys
   # Choose one of the providers below:
   # OPENAI_API_KEY=your_openai_key_here
   # OR
   # GROQ_API_KEY=your_groq_key_here
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open in your browser**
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

# API Keys (choose one provider)
OPENAI_API_KEY=sk-...your-key-here
# OR
GROQ_API_KEY=gsk_...your-key-here

# Optional: API Endpoint URLs
OPENAI_API_URL=https://api.openai.com/v1
GROQ_API_URL=https://api.groq.com/openai/v1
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

The following npm scripts are available:

```bash
# Start the development server
npm start

# Run with nodemon (auto-restart on file changes) - if installed
npm run dev

# Check for Groq API key warning
npm test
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

The integrated chat feature powered by OpenAI or Groq API allows visitors to:

- Ask questions about your background
- Inquire about specific projects or experiences
- Learn about your skills and qualifications

### API Endpoint

**POST** `/api/chat`

Request body:
```json
{
  "message": "User message here",
  "context": "resume" // Optional context for better responses
}
```

Response:
```json
{
  "reply": "AI-generated response",
  "success": true
}
```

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
**Last Updated**: March 1, 2026  
**Version**: 1.0.0

**Happy networking!** 🚀

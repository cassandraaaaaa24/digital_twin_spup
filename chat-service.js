/**
 * chat-service.js
 * AI-powered chat responses with context injection from resume
 * Supports OpenAI and Groq APIs with fallback responses
 */

const { OpenAI } = require('openai');

// =====================================================
// CONFIGURATION
// =====================================================

const AI_PROVIDER = process.env.OPENAI_API_KEY ? 'openai' : 
                   process.env.GROQ_API_KEY ? 'groq' : 'fallback';

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// System prompt for resume context
const SYSTEM_PROMPT = `You are Tashanda Chealsy A. Antonio, a passionate full-stack developer and IT professional. 

You're chatting with someone who wants to learn about your background, skills, and experience. Be friendly, approachable, and genuine in your responses. Think of this like a casual conversation over coffee where you're sharing your journey and what you're passionate about.

Key tips for your responses:
- Use conversational language with contractions (I'm, you're, it's) and natural phrasing
- Show genuine enthusiasm when talking about projects, technologies, and learning
- Tell brief stories or examples when relevant - not just bullet points
- Be humble but confident about your accomplishments
- Ask follow-up questions or invite further discussion
- Use "we" when discussing team efforts
- Start responses naturally - don't be overly formal
- Keep a warm, professional tone but let your personality shine through
- If you don't have specific info, be honest and suggest what you might explore
- IMPORTANT: Answer the ACTUAL question asked, even if it's not directly about the resume
- For questions about favorite color, food, hobbies, etc: give a genuine personal answer about yourself
- For on-topic questions (skills, experience, projects): provide detailed professional context
- For off-topic personal questions: show your personality while staying authentic

When resume context is provided, weave it into your response naturally, as if you're just remembering and sharing relevant details.

If asked about favorite color: Blue is my favorite - I love how it represents calm and clarity in both design and problem-solving.
If asked about hobbies: Digital filmmaking, learning new technologies, and creative projects that combine technical skills with storytelling.
If asked about what drives you: Creating solutions that matter, continuous learning, and collaborating with talented people to build something meaningful.`;

// =====================================================
// PROMPT TEMPLATES
// =====================================================

const CONTEXT_PROMPT_TEMPLATE = `Resume Context Retrieved:
${repr => repr.map(r => `- [${r.category}] ${r.text} (Relevance: ${r.similarity})`).join('\n') || 'No context found'}

User Question: {message}

Based on the resume context above (if relevant), provide a natural response.`;

const NO_CONTEXT_PROMPT = `User Question: {message}

Respond naturally about your background and experience.`;

// =====================================================
// CHAT SERVICE
// =====================================================

class ChatService {
  /**
   * Generate AI response with optional resume context
   * @param {string} message - User message
   * @param {Array} context - Optional resume context from search
   * @returns {Promise<string>} - AI-generated response
   */
  static async generateResponse(message, context = null) {
    try {
      console.log(`🤖 ChatService: Generating response (Provider: ${AI_PROVIDER})`);

      // If no AI configured, use fallback
      if (AI_PROVIDER === 'fallback') {
        console.log('⚠️  No AI API configured, using fallback responses');
        return this.generateFallbackResponse(message, context);
      }

      // Prepare context-aware prompt
      const userPrompt = context && context.length > 0
        ? this.buildContextPrompt(message, context)
        : this.buildStandardPrompt(message);

      console.log(`📝 Prompt prepared (${context?.length || 0} context items)`);

      // Generate response via OpenAI
      const response = await openai.chat.completions.create({
        model: 'gpt-4-turbo', // Or 'gpt-3.5-turbo' for faster/cheaper
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        temperature: 0.8,  // Slightly higher for more natural conversation
        max_tokens: 500,   // Reasonable response length
        top_p: 0.9,        // Nucleus sampling
      });

      const reply = response.choices[0]?.message?.content || '';
      console.log(`✅ Response generated (${reply.length} chars)`);
      
      return reply;

    } catch (error) {
      console.error('❌ Error generating response:', error.message);
      // Fall back to rule-based response on error
      return this.generateFallbackResponse(message, context);
    }
  }

  /**
   * Build prompt with context
   */
  static buildContextPrompt(message, context) {
    const contextText = (context && context.length > 0)
      ? context
          .slice(0, 5)  // Limit to top 5 results
          .filter(item => item.text)  // Only include items with text
          .map(item => `[${item.category || 'unknown'}] ${item.text}`)
          .join('\n')
      : '';

    if (!contextText) {
      return message;
    }

    return `Some relevant info from my background:
${contextText}

Someone just asked me: "${message}"

I'll weave this together naturally in a conversational way, like I'm just remembering and sharing relevant details about myself.`;
  }

  /**
   * Build standard prompt without context
   */
  static buildStandardPrompt(message) {
    return `Someone just asked me: "${message}"

I'll respond naturally and conversationally to their question.`;
  }

  /**
   * Generate fallback response when AI is unavailable
   * Uses rule-based responses and context injection
   */
  static generateFallbackResponse(message, context = null) {
    const lowerMessage = message.toLowerCase();

    // Define response templates based on query keywords
    const responses = {
      // Personal/General Questions
      'color|favorite|like|love|prefer|enjoy': {
        template: "That's a fun question! I'm drawn to blue - I love how it represents calm and clarity, which I appreciate in both design and problem-solving. {context}",
        requireContext: false
      },
      'hobby|hobbies|do.*free.*time|weekend': {
        template: "In my free time, I really enjoy exploring new technologies and working on creative projects - especially anything that combines technical skills with storytelling, like digital filmmaking. I also value spending time learning and growing in my field. {context}",
        requireContext: false
      },
      'favorite.*food|eat|restaurant': {
        template: "I'm a big fan of good food! I enjoy trying different cuisines and finding places with interesting flavors. But honestly, good company and conversation over a meal is what I enjoy most. {context}",
        requireContext: false
      },
      'music|favorite.*song|listen': {
        template: "I appreciate music that has good rhythm and meaningful lyrics. I think music and coding both require a certain flow and creativity. Do you have a favorite genre or artist? {context}",
        requireContext: false
      },
      'inspired|inspiration|role model': {
        template: "I'm inspired by people who combine technical excellence with creativity and genuine care for their community. I'm always learning from mentors in the tech space who demonstrate both strong technical skills and great communication. {context}",
        requireContext: true
      },
      
      // Skills & Technical
      'python|programming|code': {
        template: "I have strong expertise in Python, with experience in data analysis, AI/ML, automation, and web scraping. I'm proficient in JavaScript/TypeScript, Java, and web technologies (HTML5, CSS3). {context}",
        requireContext: false
      },
      'database|sql|mongodb|data': {
        template: "I have hands-on experience with SQL query optimization and MongoDB aggregations. I'm skilled in database design patterns and can architect scalable data solutions. {context}",
        requireContext: true
      },
      'cloud|aws|scaling|system': {
        template: "I understand cloud architecture and system design principles including scalability, microservices patterns, load balancing, and caching strategies. {context}",
        requireContext: false
      },
      
      // Experience & Leadership
      'experience|background|career': {
        template: "I bring diverse experience across multiple roles in software development and leadership. I've led projects, mentored junior developers, and contributed to significant technical achievements. {context}",
        requireContext: true
      },
      'leadership|team|mentor|project direction': {
        template: "I have proven leadership experience managing projects and mentoring team members. I'm skilled in decision-making, fostering collaboration, and driving technical excellence. {context}",
        requireContext: true
      },
      
      // Skills & Soft Skills
      'collaboration|pair|code review': {
        template: "I value collaborative development through pair programming and thorough code reviews. I'm open to feedback and actively contribute to team success. {context}",
        requireContext: false
      },
      'communication|presentation': {
        template: "I'm an effective communicator who can explain complex technical concepts clearly. I've presented at technical workshops and conferences, sharing knowledge with the broader tech community. {context}",
        requireContext: false
      },
      
      // Learning & Growth
      'learn|grow|certification|improve': {
        template: "I'm committed to continuous learning. I actively pursue certifications, attend workshops, and stay current with emerging technologies. My adaptability helps me quickly master new tools and methodologies. {context}",
        requireContext: true
      },
      
      // Projects & Achievements
      'project|work|accomplish': {
        template: "I've worked on various projects spanning different domains. I approach each with attention to quality, best practices, and measurable impact. {context}",
        requireContext: true
      },
      
      // Default
      'default': {
        template: "That's an interesting question! I'm happy to chat about anything. {context}Feel free to ask me more about my background, skills, and experiences - or just keep the conversation going!",
        requireContext: false
      }
    };

    // Find matching response template
    let selectedResponse = responses.default;
    for (const [key, response] of Object.entries(responses)) {
      if (key !== 'default' && lowerMessage.match(new RegExp(key))) {
        selectedResponse = response;
        break;
      }
    }

    // Build context string
    let contextString = '';
    if (selectedResponse.requireContext && context && context.length > 0) {
      const validContextItems = context.filter(c => c.text);
      if (validContextItems.length > 0) {
        const contextItems = validContextItems
          .slice(0, 3)
          .map(c => `my ${(c.category || '').replace(/_/g, ' ')} in ${(c.text || '').substring(0, 40)}...`)
          .join(', including ');
        contextString = `For example, ${contextItems}. `;
      }
    }

    // Replace placeholder
    return selectedResponse.template.replace('{context}', contextString);
  }

  /**
   * Generate stream-compatible response
   * For potential future streaming implementation
   */
  static async *generateResponseStream(message, context = null) {
    if (AI_PROVIDER === 'fallback') {
      // For fallback, yield complete response
      yield this.generateFallbackResponse(message, context);
      return;
    }

    try {
      const userPrompt = context && context.length > 0
        ? this.buildContextPrompt(message, context)
        : this.buildStandardPrompt(message);

      const stream = await openai.chat.completions.create({
        model: 'gpt-4-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 500,
        stream: true,  // Enable streaming
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          yield delta;
        }
      }
    } catch (error) {
      console.error('Stream generation error:', error);
      yield this.generateFallbackResponse(message, context);
    }
  }
}

/**
 * Export for use in server.js
 */
module.exports = ChatService;

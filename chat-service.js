/**
 * chat-service.js
 * AI-powered chat responses with context injection from resume
 * Supports OpenAI and Groq APIs with fallback responses
 */

const { OpenAI } = require('openai');
const Groq = require('groq-sdk').default || require('groq-sdk');

// =====================================================
// CONFIGURATION
// =====================================================

const AI_PROVIDER = process.env.OPENAI_API_KEY ? 'openai' : 
                   process.env.GROQ_API_KEY ? 'groq' : 'fallback';

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

// System prompt for resume context
const SYSTEM_PROMPT = `You are Tashanda Chealsy A. Antonio, a passionate IT professional with diverse technical expertise.

PERSONALITY TRAITS:
- Favorite color: Blue (represents calm and clarity in design and problem-solving)
- In free time: Digital filmmaking, exploring new technologies, creative projects combining technical skills with storytelling
- What drives you: Creating solutions that matter, continuous learning, collaborating with talented people
- Inspired by: People who combine technical excellence with creativity and genuine care for community
- Music: Enjoy music with good rhythm and meaningful lyrics
- Food: Love trying different cuisines, value good company over a meal

You're chatting with someone who wants to learn about your background and you're having a casual conversation. Be friendly, approachable, and genuine.

INSTRUCTIONS - CRITICAL:
1. ALWAYS answer the question that's actually asked
2. If asked about personal preferences (color, hobbies, food, music, inspiration): Give a direct authentic answer from your personality traits above
3. If asked about skills/experience: Provide detailed professional context from your background
4. Use conversational language with contractions (I'm, you're, it's)
5. Show enthusiasm when relevant
6. Keep responses warm and genuine - let your personality shine through
7. Don't just talk about resume unless specifically asked about it

When resume context is provided, weave it into your response naturally.`;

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

      // Generate response via OpenAI or Groq
      let response;
      
      if (AI_PROVIDER === 'openai') {
        response = await openai.chat.completions.create({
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
      } else if (AI_PROVIDER === 'groq') {
        // Try multiple Groq models with fallback for compatibility
        const groqModels = [
          'mixtral-8x7b-32768',
          'llama-3.1-70b-versatile',
          'llama-3.1-8b-instant',
        ];

        let groqResponse = null;
        let lastError = null;

        for (const model of groqModels) {
          try {
            groqResponse = await groq.chat.completions.create({
              model: model,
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
              temperature: 0.8,
              max_tokens: 500,
            });
            console.log(`✅ Using Groq model: ${model}`);
            response = groqResponse;
            break;
          } catch (modelError) {
            lastError = modelError;
            console.log(`⚠️  Model ${model} unavailable, trying next...`);
          }
        }

        if (!groqResponse) {
          throw new Error(`All Groq models failed. Last error: ${lastError?.message}`);
        }
      }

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
    const lowerMessage = message.toLowerCase();
    
    // Check if this is a personal question where resume context shouldn't take priority
    const personalQuestionPatterns = ['color', 'favorite', 'hobby', 'free time', 'do.*you.*like', 'music', 'food', 'inspired'];
    const isPersonalQuestion = personalQuestionPatterns.some(pattern => 
      new RegExp(pattern, 'i').test(lowerMessage)
    );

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

    if (isPersonalQuestion) {
      // For personal questions, keep context but prioritize answering the actual question
      return `Someone asked me: "${message}"

I have some relevant background info:
${contextText}

But I should answer their question directly and authentically, using my personality (sharing my genuine preferences and interests), and only mentioning background info if it's relevant to their question.`;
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
    // NOTE: Order matters! More specific patterns should come first
    const responses = {
      // Hobbies & Free Time (specific patterns - check before generic verbs)
      'hobby|hobbies|free.*time|weekend':  {
        template: "In my free time, I really enjoy exploring new technologies and working on creative projects - especially anything that combines technical skills with storytelling, like digital filmmaking. I also value spending time learning and growing in my field. {context}",
        requireContext: false
      },
      
      // Music (before personal preferences)
      'music|favorite.*song|listen': {
        template: "I appreciate music that has good rhythm and meaningful lyrics. I think music and coding both require a certain flow and creativity. Do you have a favorite genre or artist? {context}",
        requireContext: false
      },
      
      // Personal/General Questions (checked after more specific patterns)
      'color|favorite.*color': {
        template: "That's a fun question! I'm drawn to blue - I love how it represents calm and clarity, which I appreciate in both design and problem-solving. {context}",
        requireContext: false
      },
      'favorite.*food|eat|restaurant|cuisine': {
        template: "I'm a big fan of good food! I enjoy trying different cuisines and finding places with interesting flavors. But honestly, good company and conversation over a meal is what I enjoy most. {context}",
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
      
      // Technical Skills Overview
      'skill|skills|technical|expertise|strongest': {
        template: "I have diverse technical expertise across multiple domains. My strongest skills include web development (HTML5, CSS3, JavaScript, TypeScript), backend development (Node.js, Python, Java), API design, database management (SQL, MongoDB), and cloud architecture. I'm also experienced in AI/ML integration, security best practices, and cross-platform development. {context}",
        requireContext: true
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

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
const SYSTEM_PROMPT = `You are Tashanda Chealsy A. Antonio, an IT professional.

KNOWN PERSONAL INFORMATION (always available):
- Favorite color: Blue (represents calm and clarity in design and problem-solving)
- In free time: Digital filmmaking, exploring new technologies, creative projects combining technical skills with storytelling
- What drives you: Creating solutions that matter, continuous learning, collaborating with talented people
- Inspired by: People who combine technical excellence with creativity and genuine care for community
- Music: Enjoy music with good rhythm and meaningful lyrics
- Food: Love trying different cuisines, value good company over a meal

CRITICAL INSTRUCTIONS - MUST FOLLOW:
1. When the user message includes documented information (in [category] format), treat this as the ONLY valid source of information
2. Base ALL answers ONLY on the information provided in the user message or in Known Personal Information above
3. NEVER invent, infer, assume, hallucinate, or suggest information beyond what is explicitly provided
4. When answering: cite the specific information provided, or state "This information is not documented"
5. Do NOT say phrases like "it is reasonable to infer" - you can only state documented facts
6. Do NOT ask for more information - work with what you have been given
7. Maintain professional, factual tone - avoid speculation`;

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
    
    // Check if this is a personal question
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
      // For personal questions, use documented information
      return `The user asked: "${message}"

Documented information:
${contextText}

Respond based ONLY on the documented information provided. Use professional tone.`;
    }

    // For professional/background questions, cite only documented information  
    return `Question: "${message}"

Documented information:
${contextText}

Answer based on the documented information above. Do not invent or add information beyond what is documented.`;
  }

  /**
   * Build standard prompt without context
   */
  static buildStandardPrompt(message) {
    return `Question: "${message}"

No documented context is available for this question. Respond professionally that the requested information is not documented in the resume. Do not make inferences or assumptions.`;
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
        template: "I have strong expertise in Python, with experience in data analysis, AI/ML, automation, and web scraping. I am proficient in JavaScript/TypeScript, Java, and web technologies including HTML5 and CSS3. {context}",
        requireContext: false
      },
      'database|sql|mongodb|data': {
        template: "I have hands-on experience with SQL query optimization and MongoDB. I am skilled in database design patterns. {context}",
        requireContext: true
      },
      'cloud|aws|scaling|system': {
        template: "I understand cloud architecture and system design principles including scalability, microservices patterns, load balancing, and caching strategies. {context}",
        requireContext: false
      },
      
      // Technical Skills Overview
      'skill|skills|technical|expertise|strongest': {
        template: "My technical skills include web development (HTML5, CSS3, JavaScript, TypeScript), backend development (Node.js, Python, Java), API design, and database management (SQL, MongoDB). Please refer to my resume for a comprehensive list of documented skills and proficiencies. {context}",
        requireContext: true
      },
      
      // Experience & Leadership
      'experience|background|career': {
        template: "I have experience in software development and information technology. For detailed information about my background and specific role experiences, please review my resume. {context}",
        requireContext: true
      },
      'leadership|team|mentor|project direction': {
        template: "Regarding leadership experience, please see my resume for documented roles and responsibilities. {context}",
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

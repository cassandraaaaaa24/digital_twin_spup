/**
 * interview-service.js
 * Interview Simulator Service
 * Generates interview questions based on job descriptions,
 * has the digital twin answer them, and scores each answer.
 */

const fs = require('fs');
const path = require('path');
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

const HISTORY_FILE = path.join(__dirname, 'interview_history.json');
const JOBS_DIR = path.join(__dirname, 'jobs');
const QUESTIONS_PER_SESSION = 5;

// =====================================================
// JOB LOADING
// =====================================================

/**
 * Load all job files from the jobs/ folder
 * @returns {Array} List of { id, title, company, filename, content }
 */
function loadJobs() {
  const jobs = [];
  if (!fs.existsSync(JOBS_DIR)) return jobs;

  const files = fs.readdirSync(JOBS_DIR).filter(f => f.endsWith('.md'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(JOBS_DIR, file), 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    // First line is job title (# Title), second is company (# Company)
    const title = (lines[0] || '').replace(/^#+\s*/, '').trim();
    const company = (lines[1] || '').replace(/^#+\s*/, '').trim();
    jobs.push({
      id: file.replace('.md', ''),
      title,
      company,
      filename: file,
      content
    });
  }
  return jobs;
}

// =====================================================
// AI HELPERS
// =====================================================

/**
 * Send a prompt to the AI provider and get a response
 */
async function aiChat(systemPrompt, userPrompt, temperature = 0.7) {
  if (AI_PROVIDER === 'fallback') {
    throw new Error('No AI provider configured. Set GROQ_API_KEY or OPENAI_API_KEY in .env');
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  if (AI_PROVIDER === 'openai') {
    const response = await openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages,
      temperature,
      max_tokens: 1500
    });
    return response.choices[0]?.message?.content || '';
  }

  // Groq with model fallback
  const models = [
    'mixtral-8x7b-32768',
    'llama-3.1-70b-versatile',
    'llama-3.1-8b-instant'
  ];
  let lastError;
  for (const model of models) {
    try {
      const response = await groq.chat.completions.create({
        model,
        messages,
        temperature,
        max_tokens: 1500
      });
      return response.choices[0]?.message?.content || '';
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(`All Groq models failed: ${lastError?.message}`);
}

// =====================================================
// INTERVIEW FLOW
// =====================================================

/**
 * Generate interview questions for a given job description
 * @param {string} jobContent - The full job description markdown
 * @returns {Promise<string[]>} Array of 5 interview questions
 */
async function generateQuestions(jobContent) {
  const systemPrompt = `You are a professional interviewer. Generate exactly 5 interview questions for a job candidate based on the job description provided. The questions should:
1. Be directly relevant to the required skills, responsibilities, and qualifications listed
2. Mix technical and behavioral questions
3. Be specific enough to test actual knowledge, not just generic interview questions
4. Be numbered 1-5

Return ONLY the 5 numbered questions, one per line. No extra text.`;

  const raw = await aiChat(systemPrompt, `Job Description:\n${jobContent}`);

  // Parse numbered questions
  const questions = raw
    .split('\n')
    .map(l => l.trim())
    .filter(l => /^\d+[\.\)]\s/.test(l))
    .map(l => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .slice(0, QUESTIONS_PER_SESSION);

  if (questions.length < QUESTIONS_PER_SESSION) {
    throw new Error(`AI only generated ${questions.length} questions. Please try again.`);
  }
  return questions;
}

/**
 * Have the digital twin answer an interview question using resume context
 * @param {string} question - The interview question
 * @param {Array} resumeContext - Relevant resume sections from vector search
 * @returns {Promise<string>} The digital twin's answer
 */
async function answerQuestion(question, resumeContext) {
  const contextText = (resumeContext && resumeContext.length > 0)
    ? resumeContext.map(c => `[${c.category}] ${c.text}`).join('\n')
    : 'No specific resume context available.';

  const systemPrompt = `You are Tashanda Chealsy A. Antonio, an IT professional, in a job interview. Answer the interviewer's question using ONLY the resume information provided below. Speak in first person as yourself.

Resume Information:
${contextText}

Rules:
- Answer confidently based on what is documented
- If your resume doesn't cover the topic, be honest and say you're eager to learn
- Keep answers concise (3-6 sentences)
- Be professional and personable`;

  return await aiChat(systemPrompt, `Interviewer's Question: ${question}`);
}

/**
 * Score the digital twin's answer against the job requirements
 * @param {string} question - The interview question
 * @param {string} answer - The digital twin's answer
 * @param {string} jobContent - The full job description
 * @returns {Promise<{score: number, feedback: string}>}
 */
async function scoreAnswer(question, answer, jobContent) {
  const systemPrompt = `You are an interview evaluator. Score the candidate's answer to the interview question on a scale of 0-100 based on:
- Relevance to the question and job requirements
- Specificity and use of concrete examples or skills
- Professionalism and communication quality
- Honesty (not over-claiming)

Job Description:
${jobContent}

Return your response in EXACTLY this format (no other text):
SCORE: [number 0-100]
FEEDBACK: [1-2 sentence evaluation]`;

  const raw = await aiChat(
    systemPrompt,
    `Question: ${question}\n\nCandidate's Answer: ${answer}`,
    0.3 // Low temperature for consistent scoring
  );

  // Parse score and feedback
  const scoreMatch = raw.match(/SCORE:\s*(\d+)/i);
  const feedbackMatch = raw.match(/FEEDBACK:\s*(.+)/i);

  const score = scoreMatch ? Math.min(100, Math.max(0, parseInt(scoreMatch[1], 10))) : 50;
  const feedback = feedbackMatch ? feedbackMatch[1].trim() : 'No feedback generated.';

  return { score, feedback };
}

// =====================================================
// HISTORY MANAGEMENT
// =====================================================

/**
 * Load interview history from file
 */
function loadHistory() {
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

/**
 * Save an interview session to history
 */
function saveSession(session) {
  const history = loadHistory();
  history.push(session);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
}

// =====================================================
// MAIN INTERVIEW RUNNER
// =====================================================

/**
 * Run a full interview simulation for a given job
 * @param {string} jobContent - Job description text
 * @param {string} jobTitle - Job title for logging
 * @param {string} jobCompany - Company name
 * @param {Function} searchFn - Function(query) that returns resume context from vector search
 * @returns {Promise<Object>} Full interview session result
 */
async function runInterview(jobContent, jobTitle, jobCompany, searchFn) {
  console.log(`🎤 Starting interview simulation for: ${jobTitle} at ${jobCompany}`);

  // Step 1: Generate questions
  const questions = await generateQuestions(jobContent);
  console.log(`📋 Generated ${questions.length} questions`);

  // Step 2: Answer each question and score
  const results = [];
  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    console.log(`  ❓ Q${i + 1}: ${question.substring(0, 60)}...`);

    // Get resume context for this question
    let resumeContext = [];
    try {
      resumeContext = await searchFn(question);
    } catch (err) {
      console.warn(`  ⚠️ Context search failed for Q${i + 1}:`, err.message);
    }

    // Digital twin answers
    const answer = await answerQuestion(question, resumeContext);

    // Score the answer
    const { score, feedback } = await scoreAnswer(question, answer, jobContent);
    console.log(`  📊 Q${i + 1} Score: ${score}%`);

    results.push({ question, answer, score, feedback });
  }

  // Build session
  const overallScore = Math.round(results.reduce((s, r) => s + r.score, 0) / results.length);
  const session = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toISOString(),
    job: { title: jobTitle, company: jobCompany },
    questions: results,
    overallScore
  };

  // Save to history
  saveSession(session);
  console.log(`✅ Interview complete. Overall score: ${overallScore}%`);

  return session;
}

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  loadJobs,
  runInterview,
  loadHistory,
  QUESTIONS_PER_SESSION
};

/**
 * Embeddings Pipeline
 * Extracts resume sections and generates sparse vectors for semantic search
 * 
 * This module:
 * - Extracts 143+ sections from resume data (actual data.js structure)
 * - Generates sparse vectors using BM25-like tokenization
 * - Maps tokens to 1024-dimensional sparse vector indices
 * 
 * Data Structure Breakdown:
 * - Personal: 8 sections
 * - Education: 11 sections (including SHS/JHS)
 * - Certifications: 32 + descriptions = ~48 sections
 * - Events: 11 + descriptions = ~22 sections
 * - Affiliations: 4 + descriptions = ~8 sections
 * - Skills: 37 sections (across 6 categories)
 * TOTAL: ~143+ sections
 */

const crypto = require('crypto');

/**
 * Generate a sparse vector representation of text
 * Uses BM25-like tokenization with stopword filtering
 * Upstash expects { indices: number[], values: number[] } format
 * @param {string} text - Input text to vectorize
 * @returns {object} Sparse vector with indices and values arrays
 */
function generateSparseVector(text) {
  const stopwords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'can', 'their', 'this', 'that',
    'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what',
    'which', 'who', 'whom', 'where', 'when', 'why', 'how', 'are', 'am'
  ]);

  // Tokenize and filter
  const tokens = text
    .toLowerCase()
    .split(/\s+/)
    .filter(token => {
      // Remove punctuation and short tokens
      const cleaned = token.replace(/[^\w]/g, '');
      return cleaned.length > 2 && !stopwords.has(cleaned);
    });

  if (tokens.length === 0) {
    return { indices: [], values: [] };
  }

  // Count token frequencies
  const tokenFreq = {};
  tokens.forEach(token => {
    tokenFreq[token] = (tokenFreq[token] || 0) + 1;
  });

  // Hash tokens to indices in 1024-dimensional space
  const indexValueMap = {}; // To avoid duplicate indices
  const dimension = 1024;

  Object.entries(tokenFreq).forEach(([token, freq]) => {
    // Hash token to index
    const hash = crypto.createHash('md5').update(token).digest();
    const index = hash.readUInt32BE(0) % dimension;
    
    // Normalize frequency
    const normalizedValue = Math.min(Math.max(freq / tokens.length, 0.1), 1.0);
    
    // Use max frequency if index already exists
    if (indexValueMap[index]) {
      indexValueMap[index] = Math.max(indexValueMap[index], normalizedValue);
    } else {
      indexValueMap[index] = normalizedValue;
    }
  });

  // Convert to arrays
  const indices = Object.keys(indexValueMap).map(k => parseInt(k)).sort((a, b) => a - b);
  const values = indices.map(idx => indexValueMap[idx]);

  return {
    indices,
    values
  };
}

/**
 * Extract all resume sections for vectorization
 * Returns an array of {id, text, category, textPreview}
 * Handles actual data.js structure with 143+ sections
 * @param {object} resumeData - Resume data object
 * @returns {array} Array of resume sections
 */
function extractResumeSections(resumeData) {
  const sections = [];

  // ============ PERSONAL INFORMATION (8 sections) ============
  const personal = resumeData.personal || {};
  const personalFields = [
    { field: 'name', value: personal.name },
    { field: 'birthDate', value: personal.birthDate },
    { field: 'birthplace', value: personal.birthplace },
    { field: 'gender', value: personal.gender },
    { field: 'citizenship', value: personal.citizenship },
    { field: 'religion', value: personal.religion },
    { field: 'address', value: personal.address },
    { field: 'email', value: personal.email }
  ];

  personalFields.forEach(({ field, value }) => {
    if (value) {
      const text = String(value);
      sections.push({
        id: `personal_${field}`,
        text,
        category: 'personal',
        textPreview: text.substring(0, 100)
      });
    }
  });

  // ============ EDUCATION (11 sections) ============
  // Main degree
  const edu = resumeData.education || {};
  if (edu.degree) {
    sections.push({
      id: 'education_degree',
      text: String(edu.degree),
      category: 'education',
      textPreview: String(edu.degree).substring(0, 100)
    });
  }
  if (edu.school) {
    sections.push({
      id: 'education_school',
      text: String(edu.school),
      category: 'education',
      textPreview: String(edu.school).substring(0, 100)
    });
  }
  if (edu.years) {
    sections.push({
      id: 'education_years',
      text: String(edu.years),
      category: 'education',
      textPreview: String(edu.years).substring(0, 100)
    });
  }
  if (edu.capstone) {
    sections.push({
      id: 'education_capstone',
      text: String(edu.capstone),
      category: 'education',
      textPreview: String(edu.capstone).substring(0, 100)
    });
  }
  
  // Combined current education
  if (edu.degree || edu.school) {
    const combined = `${edu.degree || ''} ${edu.school || ''} ${edu.years || ''}`.trim();
    sections.push({
      id: 'education_current_summary',
      text: combined,
      category: 'education',
      textPreview: combined.substring(0, 100)
    });
  }

  // Senior High School
  if (edu.shs) {
    const sh = edu.shs;
    if (sh.school) {
      sections.push({
        id: 'education_shs_school',
        text: String(sh.school),
        category: 'education',
        textPreview: String(sh.school).substring(0, 100)
      });
    }
    if (sh.years) {
      sections.push({
        id: 'education_shs_years',
        text: String(sh.years),
        category: 'education',
        textPreview: String(sh.years).substring(0, 100)
      });
    }
  }

  // Junior High School
  if (edu.jhs) {
    const jh = edu.jhs;
    if (jh.school) {
      sections.push({
        id: 'education_jhs_school',
        text: String(jh.school),
        category: 'education',
        textPreview: String(jh.school).substring(0, 100)
      });
    }
    if (jh.years) {
      sections.push({
        id: 'education_jhs_years',
        text: String(jh.years),
        category: 'education',
        textPreview: String(jh.years).substring(0, 100)
      });
    }
  }

  // ============ CERTIFICATIONS (32 + descriptions = ~48 sections) ============
  (resumeData.certifications || []).forEach((cert, idx) => {
    // Full certification entry
    const certText = `${cert.title || ''} - ${cert.org || ''} (${cert.date || ''})`.trim();
    sections.push({
      id: `cert_${idx}`,
      text: certText,
      category: 'certifications',
      textPreview: certText.substring(0, 100)
    });
    
    // Also add description if available
    if (cert.desc) {
      sections.push({
        id: `cert_${idx}_desc`,
        text: String(cert.desc),
        category: 'certifications',
        textPreview: String(cert.desc).substring(0, 100)
      });
    }
  });

  // ============ EVENTS/WORKSHOPS/CONFERENCES (11 + descriptions = ~22 sections) ============
  (resumeData.events || []).forEach((event, idx) => {
    // Full event entry
    const eventText = `${event.title || ''} at ${event.venue || ''} on ${event.date || ''}`.trim();
    sections.push({
      id: `event_${idx}`,
      text: eventText,
      category: 'events',
      textPreview: eventText.substring(0, 100)
    });
    
    // Also add description if available
    if (event.desc) {
      sections.push({
        id: `event_${idx}_desc`,
        text: String(event.desc),
        category: 'events',
        textPreview: String(event.desc).substring(0, 100)
      });
    }
  });

  // ============ AFFILIATIONS (4 + descriptions = ~8 sections) ============
  (resumeData.affiliations || []).forEach((aff, idx) => {
    // Full affiliation entry
    const affText = `${aff.role || ''} at ${aff.organization || ''} (${aff.period || ''})`.trim();
    sections.push({
      id: `aff_${idx}`,
      text: affText,
      category: 'affiliations',
      textPreview: affText.substring(0, 100)
    });
    
    // Also add description if available
    if (aff.desc) {
      sections.push({
        id: `aff_${idx}_desc`,
        text: String(aff.desc),
        category: 'affiliations',
        textPreview: String(aff.desc).substring(0, 100)
      });
    }
  });

  // ============ SKILLS (37 sections across 6 categories) ============
  const skills = resumeData.skills || {};

  // Technical Areas
  if (skills['Technical Areas']) {
    skills['Technical Areas'].forEach((skill, idx) => {
      const skillText = `${skill.area || ''} - ${skill.examples || ''}`.trim();
      sections.push({
        id: `skill_tech_${idx}`,
        text: skillText,
        category: 'skills_technical',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  // Programming Languages
  if (skills['Programming Languages']) {
    skills['Programming Languages'].forEach((skill, idx) => {
      const skillText = `${skill.lang || ''} (${skill.proficiency || ''}) - ${skill.useCases || ''}`.trim();
      sections.push({
        id: `skill_lang_${idx}`,
        text: skillText,
        category: 'skills_languages',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  // Frameworks & Libraries
  if (skills['Frameworks & Libraries']) {
    skills['Frameworks & Libraries'].forEach((skill, idx) => {
      const skillText = `${skill.name || ''} - ${skill.details || ''}`.trim();
      sections.push({
        id: `skill_framework_${idx}`,
        text: skillText,
        category: 'skills_frameworks',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  // Databases
  if (skills['Databases']) {
    skills['Databases'].forEach((skill, idx) => {
      const skillText = `${skill.system || ''} (${skill.proficiency || ''}) - ${skill.features || ''}`.trim();
      sections.push({
        id: `skill_db_${idx}`,
        text: skillText,
        category: 'skills_databases',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  // Technical IT Skills
  if (skills['Technical IT Skills']) {
    skills['Technical IT Skills'].forEach((skill, idx) => {
      const skillText = `${skill.skill || ''} (${skill.proficiency || ''}) - ${skill.details || ''}`.trim();
      sections.push({
        id: `skill_it_${idx}`,
        text: skillText,
        category: 'skills_it',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  // Soft Skills
  if (skills['Soft Skills']) {
    skills['Soft Skills'].forEach((skill, idx) => {
      const skillText = `${skill.skill || ''} - ${skill.description || ''}`.trim();
      sections.push({
        id: `skill_soft_${idx}`,
        text: skillText,
        category: 'skills_soft',
        textPreview: skillText.substring(0, 100)
      });
    });
  }

  return sections;
}

/**
 * Prepare documents for Upstash indexing
 * Combines text content with dense vector representation
 * @param {object} resumeData - Resume data object
 * @returns {array} Array of documents ready for upsertion
 */
function prepareDocumentsForUpstash(resumeData) {
  const sections = extractResumeSections(resumeData);

  return sections.map(section => {
    const vector = generateSparseVector(section.text);
    return {
      id: section.id,
      vector: vector, // Dense vector as float array
      metadata: {
        category: section.category,
        text: section.text,
        textPreview: section.textPreview,
        source: 'resume',
        dateAdded: new Date().toISOString(),
        version: '1.0'
      }
    };
  });
}

/**
 * Extract all resume sections as text corpus
 * Useful for local search fallback
 * @param {object} resumeData - Resume data object
 * @returns {object} Map of document IDs to text content
 */
function extractResumeSectionsAsCorpus(resumeData) {
  const sections = extractResumeSections(resumeData);
  const corpus = {};

  sections.forEach(section => {
    corpus[section.id] = {
      text: section.text,
      category: section.category,
      textPreview: section.textPreview
    };
  });

  return corpus;
}

/**
 * Get statistics about extracted sections
 * @param {object} resumeData - Resume data object
 * @returns {object} Statistics about sections
 */
function getExtractionStats(resumeData) {
  const sections = extractResumeSections(resumeData);
  const stats = {
    totalSections: sections.length,
    byCategory: {}
  };

  sections.forEach(section => {
    if (!stats.byCategory[section.category]) {
      stats.byCategory[section.category] = 0;
    }
    stats.byCategory[section.category]++;
  });

  return stats;
}

module.exports = {
  generateSparseVector,
  extractResumeSections,
  prepareDocumentsForUpstash,
  extractResumeSectionsAsCorpus,
  getExtractionStats
};

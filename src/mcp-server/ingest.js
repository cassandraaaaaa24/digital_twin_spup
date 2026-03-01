/**
 * ingest.js
 * MCP Server - Resume Data Ingestion Module
 * Handles uploading and managing resume vectors in Upstash
 */

const { Index } = require('@upstash/vector');
const dotenv = require('dotenv');

dotenv.config();

// =====================================================
// UPSTASH INDEX INITIALIZATION
// =====================================================

const upstashIndex = new Index({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

// =====================================================
// INGESTION SERVICE
// =====================================================

class IngestService {
  /**
   * Ingest resume sections into Upstash Vector DB
   * @param {Object} resumeData - Resume data object with sections
   * @param {Object} options - Configuration options
   * @returns {Promise<Object>} - Ingestion results
   */
  static async ingestResumeData(resumeData, options = {}) {
    try {
      const { verbose = false, batchSize = 25 } = options;

      console.log('🚀 Starting resume data ingestion...\n');

      // Extract all sections from resume data
      const sections = this.extractSections(resumeData);
      console.log(`📊 Extracted ${sections.length} resume sections\n`);

      // Prepare documents for upload
      const documents = sections.map((section, idx) => ({
        id: section.id,
        data: section.text,
        metadata: {
          category: section.category,
          textPreview: section.textPreview,
          source: 'resume',
          dateAdded: new Date().toISOString(),
          version: '1.0'
        }
      }));

      // Upload in batches
      const results = await this.uploadInBatches(documents, batchSize, verbose);

      return {
        success: true,
        totalSections: sections.length,
        successfulUploads: results.successful,
        failedUploads: results.failed,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Ingestion error:', error.message);
      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Extract sections from resume data
   * @param {Object} resumeData - Resume data object
   * @returns {Array} - Extracted sections
   */
  static extractSections(resumeData) {
    const sections = [];
    const addSection = (id, category, text, preview = '') => {
      sections.push({
        id,
        category,
        text,
        textPreview: preview || text.substring(0, 100)
      });
    };

    // Personal Info
    if (resumeData.personal) {
      Object.entries(resumeData.personal).forEach(([key, value]) => {
        if (typeof value === 'string') {
          addSection(`personal_${key}`, 'personal', `${key}: ${value}`);
        }
      });
    }

    // Education
    if (resumeData.education && Array.isArray(resumeData.education)) {
      resumeData.education.forEach((edu, idx) => {
        Object.entries(edu).forEach(([key, value]) => {
          if (typeof value === 'string') {
            addSection(
              `education_${idx}_${key}`,
              'education',
              `${key}: ${value}`,
              `${edu.school} - ${edu.degree}`
            );
          }
        });
      });
    }

    // Certifications
    if (resumeData.certifications && Array.isArray(resumeData.certifications)) {
      resumeData.certifications.forEach((cert, idx) => {
        addSection(
          `certifications_${idx}`,
          'certifications',
          `${cert.name} - Issuer: ${cert.issuer} (${cert.date})`,
          cert.name
        );
      });
    }

    // Events/Workshops
    if (resumeData.events && Array.isArray(resumeData.events)) {
      resumeData.events.forEach((event, idx) => {
        addSection(
          `events_${idx}`,
          'events',
          `${event.name} - ${event.description}`,
          event.name
        );
      });
    }

    // Affiliations
    if (resumeData.affiliations && Array.isArray(resumeData.affiliations)) {
      resumeData.affiliations.forEach((aff, idx) => {
        addSection(
          `affiliations_${idx}`,
          'affiliations',
          `${aff.role} at ${aff.organization}`,
          aff.organization
        );
      });
    }

    // Skills
    if (resumeData.skills) {
      Object.entries(resumeData.skills).forEach(([category, skills]) => {
        if (Array.isArray(skills)) {
          skills.forEach((skill, idx) => {
            const skillText = typeof skill === 'object' 
              ? `${skill.name} - ${skill.description}`
              : skill;
            addSection(
              `skill_${category}_${idx}`,
              `skills_${category}`,
              skillText,
              skillText
            );
          });
        }
      });
    }

    return sections;
  }

  /**
   * Upload documents in batches
   * @param {Array} documents - Documents to upload
   * @param {number} batchSize - Batch size
   * @param {boolean} verbose - Verbose logging
   * @returns {Promise<Object>} - Upload results
   */
  static async uploadInBatches(documents, batchSize, verbose) {
    let successful = 0;
    let failed = 0;
    const batches = Math.ceil(documents.length / batchSize);

    for (let i = 0; i < batches; i++) {
      const start = i * batchSize;
      const end = Math.min(start + batchSize, documents.length);
      const batch = documents.slice(start, end);

      try {
        const response = await upstashIndex.upsert(batch);
        successful += batch.length;

        const progress = ((i + 1) / batches * 100).toFixed(0);
        console.log(
          `   Batch ${i + 1}/${batches} (${batch.length} docs) ✅ | Progress: ${progress}%`
        );

        if (verbose) {
          console.log(`   Response: ${JSON.stringify(response).substring(0, 100)}`);
        }
      } catch (error) {
        failed += batch.length;
        console.error(
          `   Batch ${i + 1}/${batches} ❌ Error: ${error.message}`
        );
      }
    }

    console.log(
      `\n✅ Upload complete: ${successful} successful, ${failed} failed\n`
    );

    return { successful, failed };
  }

  /**
   * Clear all vectors from index
   * @returns {Promise<Object>} - Clear results
   */
  static async clearIndex() {
    try {
      console.log('🗑️  Clearing index...');
      // Note: Upstash doesn't have a direct clear method
      // This is a placeholder for future implementation
      console.log('⚠️  Manual index deletion required via Upstash console');
      return { success: false, message: 'Use Upstash console to delete index' };
    } catch (error) {
      console.error('❌ Clear error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get index statistics
   * @returns {Promise<Object>} - Index stats
   */
  static async getIndexStats() {
    try {
      const info = await upstashIndex.info();
      return {
        success: true,
        stats: {
          vectorCount: info.vectorCount,
          dimension: info.dimension,
          denseModel: info.denseModel,
          sparseModel: info.sparseModel,
          similarity: info.similarity
        }
      };
    } catch (error) {
      console.error('❌ Stats error:', error.message);
      return { success: false, error: error.message };
    }
  }
}

// =====================================================
// EXPORT
// =====================================================

module.exports = IngestService;

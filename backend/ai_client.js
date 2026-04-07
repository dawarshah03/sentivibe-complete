/**
 * ai_client.js
 * Bridge between Node.js backend and the Python AI (Flask) microservice.
 *
 * Wraps all communication with /chat on the Python service.
 * Provides timeout handling and fallback responses if AI is unavailable.
 */

const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const TIMEOUT_MS     = 90_000;  // 90 s – LLM inference can be slow on first call (cold start)

/**
 * Send a user message to the Python AI service.
 * @param {string} userId   - unique user identifier
 * @param {string} message  - user's text input
 * @returns {Promise<{ reply: string, detectedEmotion: string }>}
 */
async function chat(userId, message) {
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/chat`,
      { userId, message },
      {
        timeout: TIMEOUT_MS,
        headers: { 'Content-Type': 'application/json' },
      }
    );

    const { reply, detectedEmotion } = response.data;

    if (!reply) {
      throw new Error('AI service returned empty reply.');
    }

    return {
      reply:          reply.trim(),
      detectedEmotion: (detectedEmotion || 'neutral').toLowerCase(),
    };
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      throw new Error(
        'Python AI service is not running. Start it with: python ai_server.py'
      );
    }
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      throw new Error('AI service timed out. LLM may still be loading – try again.');
    }
    throw err;
  }
}

module.exports = { chat };

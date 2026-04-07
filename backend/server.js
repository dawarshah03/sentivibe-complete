/**
 * SentiVibe – server.js
 * Express entry point: initialises middleware, mounts routes, starts server.
 *
 * Endpoints served:
 *   GET  /health                          – Node health check
 *   GET  /api/health                      – Mobile app health check
 *   POST /api/chat                        – AI chatbot (Python/LLaMA)
 *   POST /api/recommend                   – Legacy mood recommendations
 *   GET  /api/recommendations?mood=happy  – Mobile app recommendations (Spotify + YouTube)
 *   POST /api/feedback                    – Track feedback (like/skip)
 *   POST /api/auth/swap                   – Spotify OAuth token swap
 *   POST /api/auth/refresh                – Spotify OAuth token refresh
 *   POST /api/cache/clear                 – Dev: clear recommendation cache
 */

const express   = require('express');
const cors      = require('cors');
const dotenv    = require('dotenv');
const NodeCache = require('node-cache');

dotenv.config();

// ── Route imports ─────────────────────────────────────────────
const chatRoutes     = require('./routes/chat');
const recommendRoutes = require('./routes/recommend');
const feedbackRoutes  = require('./routes/feedback');

// ── Service imports ───────────────────────────────────────────
const { getRecommendationsByMood } = require('./services/spotifyService');
const { findVideosForTracks }      = require('./services/youtubeService');
const { swapToken, refreshToken }  = require('./services/authService');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Recommendation cache (1 hour TTL) ─────────────────────────
const recommendCache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Health checks ─────────────────────────────────────────────
// Simple health (original)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'SentiVibe Backend', time: new Date().toISOString() });
});

// /api/health — called by the mobile app on startup
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      spotify: !!process.env.SPOTIFY_CLIENT_ID,
      youtube: !!process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY !== 'YOUR_YOUTUBE_API_KEY_HERE',
      ai:      !!process.env.AI_SERVICE_URL,
    },
  });
});

// ── Mobile App: Mood-based Recommendations ────────────────────
// GET /api/recommendations?mood=happy&limit=10
// Pipeline: mood → Spotify search → YouTube video lookup → merged result
app.get('/api/recommendations', async (req, res) => {
  try {
    const { mood, limit = 10 } = req.query;

    if (!mood) {
      return res.status(400).json({
        error:   'Missing required parameter: mood',
        example: '/api/recommendations?mood=happy',
      });
    }

    const cacheKey = `recommendations_${mood.toLowerCase()}_${limit}`;

    // Serve from cache if available
    const cached = recommendCache.get(cacheKey);
    if (cached) {
      console.log(`[Cache] HIT for mood: ${mood}`);
      return res.json({ mood: mood.toLowerCase(), tracks: cached, cached: true, count: cached.length });
    }

    console.log(`[Cache] MISS for mood: ${mood} — fetching fresh data...`);

    // Step 1: Spotify search
    const { tracks: spotifyTracks, source } = await getRecommendationsByMood(mood, parseInt(limit));

    if (!spotifyTracks || spotifyTracks.length === 0) {
      return res.status(404).json({ error: 'No recommendations found for this mood', mood: mood.toLowerCase() });
    }

    // Step 2: YouTube video lookup (skip if tracks already have videoIds from fallback)
    const hasVideoIds = spotifyTracks.some(t => t.videoId);
    const youtubeResults = hasVideoIds
      ? spotifyTracks.map(t => t.videoId ? { videoId: t.videoId, youtubeTitle: t.title, thumbnail: null } : null)
      : await findVideosForTracks(spotifyTracks);

    // Step 3: Merge Spotify + YouTube
    const mergedTracks = spotifyTracks.map((track, i) => {
      const yt      = youtubeResults[i];
      const videoId = track.videoId || yt?.videoId || null;
      return {
        id:           i + 1,
        title:        track.title,
        artist:       track.artist,
        duration:     track.duration,
        durationMs:   track.durationMs,
        spotifyId:    track.spotifyId,
        cover:        yt?.thumbnail || track.albumArt,
        albumArt:     track.albumArt,
        videoId,
        youtubeTitle: yt?.youtubeTitle || null,
        videoUrl:     videoId ? `https://www.youtube.com/watch?v=${videoId}` : null,
      };
    });

    recommendCache.set(cacheKey, mergedTracks);

    res.json({ mood: mood.toLowerCase(), tracks: mergedTracks, cached: false, count: mergedTracks.length, source });

  } catch (err) {
    console.error('[Server] Recommendations error:', err.message);
    res.status(500).json({ error: 'Failed to fetch recommendations', message: err.message });
  }
});

// ── Spotify Auth (Mobile OAuth flow) ──────────────────────────
app.post('/api/auth/swap', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Missing authorization code' });
    res.json(await swapToken(code));
  } catch (err) {
    console.error('[Auth] Token swap error:', err.response?.data || err.message);
    res.status(err.response?.status || 500).json({
      error:   'Token swap failed',
      message: err.response?.data?.error_description || err.message,
    });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) return res.status(400).json({ error: 'Missing refresh token' });
    res.json(await refreshToken(refresh_token));
  } catch (err) {
    console.error('[Auth] Token refresh error:', err.response?.data || err.message);
    res.status(err.response?.status || 500).json({
      error:   'Token refresh failed',
      message: err.response?.data?.error_description || err.message,
    });
  }
});

// ── Cache clear (dev utility) ──────────────────────────────────
app.post('/api/cache/clear', (req, res) => {
  recommendCache.flushAll();
  res.json({ message: 'Recommendation cache cleared' });
});

// ── Original API Routes (legacy / Python AI) ──────────────────
app.use('/api/chat',     chatRoutes);
app.use('/api/recommend', recommendRoutes);
app.use('/api/feedback',  feedbackRoutes);

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[SentiVibe Error]', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎵 SentiVibe backend running on http://localhost:${PORT}`);
  console.log(`   Health:          http://localhost:${PORT}/api/health`);
  console.log(`   Recommendations: http://localhost:${PORT}/api/recommendations?mood=happy`);
  console.log(`   Chat (AI):       http://localhost:${PORT}/api/chat\n`);
});

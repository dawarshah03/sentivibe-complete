/**
 * services/spotifyService.js
 * Spotify Web API integration using Client Credentials OAuth flow.
 *
 * Features:
 *  – Token caching (auto-refresh on expiry)
 *  – getRecommendations(params, explicitAllowed)      – legacy route
 *  – getRecommendationsByMood(mood, limit)            – mobile app route
 *  – searchArtist(name) → Spotify artist ID
 *  – Graceful error handling with curated fallback data
 */

// ── Mood → search queries ─────────────────────────────────────
const MOOD_SEARCH_QUERIES = {
  happy:    ['happy upbeat pop', 'feel good dance', 'cheerful summer hits', 'positive vibes'],
  sad:      ['sad emotional ballad', 'heartbreak acoustic', 'melancholy piano', 'sad love songs'],
  excited:  ['hype energy workout', 'adrenaline EDM rock', 'pump up anthem', 'energetic hits'],
  angry:    ['angry rock metal', 'rage punk hardcore', 'aggressive heavy', 'intense dark rock'],
  relaxed:  ['chill relax ambient', 'calm acoustic peaceful', 'lofi chill', 'relaxing jazz'],
  romantic: ['romantic love songs', 'romantic rnb soul', 'love ballad', 'romantic slow dance'],
  calm:     ['chill relax ambient', 'calm acoustic peaceful', 'lofi chill', 'relaxing jazz'],
  anxious:  ['calm meditation ambient', 'soothing piano', 'anxiety relief music', 'peaceful nature'],
  lonely:   ['sad emotional ballad', 'heartbreak acoustic', 'melancholy piano', 'sad love songs'],
  focused:  ['focus study lofi', 'concentration music', 'deep work ambient', 'instrumental focus'],
};

// ── Curated fallback data (used when Spotify API fails) ───────
const FALLBACK_DATA = {
  happy: [
    { title: 'Happy', artist: 'Pharrell Williams', spotifyId: 'fakeid1', albumArt: 'https://i.scdn.co/image/ab67616d0000b2737c3c53395adde94b567d4b1e', duration: '4:00', durationMs: 240000, videoId: 'ZbZSe6N_BXs' },
    { title: "Can't Stop the Feeling!", artist: 'Justin Timberlake', spotifyId: 'fakeid2', albumArt: 'https://i.scdn.co/image/ab67616d0000b273a3c870db3ee27a3d2a3e57df', duration: '4:02', durationMs: 242000, videoId: 'ru0K8uYEZWw' },
    { title: 'Uptown Funk', artist: 'Mark Ronson ft. Bruno Mars', spotifyId: 'fakeid3', albumArt: 'https://i.scdn.co/image/ab67616d0000b27361f4139a5765e0e2b2faa7e0', duration: '4:31', durationMs: 271000, videoId: 'OPf0YbXqDm0' },
    { title: 'Shake It Off', artist: 'Taylor Swift', spotifyId: 'fakeid4', albumArt: 'https://i.scdn.co/image/ab67616d0000b273a5b3fc8a1e3a2bfb2f5850f7', duration: '3:39', durationMs: 219000, videoId: 'nfWlot6h_JM' },
    { title: 'Good Feeling', artist: 'Flo Rida', spotifyId: 'fakeid5', albumArt: 'https://i.scdn.co/image/ab67616d0000b273cb80e4c7ec37aa41b8e5a5b1', duration: '4:08', durationMs: 248000, videoId: '3OnnDqH6Wj8' },
    { title: 'On Top of the World', artist: 'Imagine Dragons', spotifyId: 'fakeid6', albumArt: 'https://i.scdn.co/image/ab67616d0000b273e8d55b5210f42ff05b0ae5e2', duration: '3:12', durationMs: 192000, videoId: 'w5tWYmIOWGk' },
    { title: 'Best Day of My Life', artist: 'American Authors', spotifyId: 'fakeid7', albumArt: 'https://i.scdn.co/image/ab67616d0000b273e6e4b87e53cf37e42d8c8eee', duration: '3:14', durationMs: 194000, videoId: 'Y66j_BUCBMY' },
    { title: 'Dynamite', artist: 'BTS', spotifyId: 'fakeid8', albumArt: 'https://i.scdn.co/image/ab67616d0000b2731c3e0a58f91ea60ac71e7235', duration: '3:19', durationMs: 199000, videoId: 'gdZLi9oWNZg' },
    { title: 'Walking on Sunshine', artist: 'Katrina & The Waves', spotifyId: 'fakeid9', albumArt: 'https://i.scdn.co/image/ab67616d0000b2731c5eecb89288c3ef5e0e50c7', duration: '3:58', durationMs: 238000, videoId: 'iPUmE-tne5U' },
    { title: 'Stronger', artist: 'Kelly Clarkson', spotifyId: 'fakeid10', albumArt: 'https://i.scdn.co/image/ab67616d0000b2738bef4e3bd5d4a8e4bbe97f9f', duration: '3:42', durationMs: 222000, videoId: 'Xn676-fLq7I' },
  ],
  sad: [
    { title: 'Someone Like You', artist: 'Adele', spotifyId: 'fakeids1', albumArt: 'https://i.scdn.co/image/ab67616d0000b2732118bf9b198b05a95ded6300', duration: '4:45', durationMs: 285000, videoId: 'hLQl3WQQoQ0' },
    { title: 'Fix You', artist: 'Coldplay', spotifyId: 'fakeids2', albumArt: 'https://i.scdn.co/image/ab67616d0000b2730b6a7f089a5d48e21e', duration: '4:55', durationMs: 295000, videoId: 'k4V3Mo61fJM' },
    { title: 'All of Me', artist: 'John Legend', spotifyId: 'fakeids3', albumArt: 'https://i.scdn.co/image/ab67616d0000b273ec41c8f3c59c8f3d8b06d7e8', duration: '5:00', durationMs: 300000, videoId: '450p7goxZqg' },
    { title: 'The Night We Met', artist: 'Lord Huron', spotifyId: 'fakeids4', albumArt: 'https://i.scdn.co/image/ab67616d0000b273d8a31c7b4e0e5d9f1a2b3c4d', duration: '3:28', durationMs: 208000, videoId: 'KtlgYxa6BMU' },
    { title: 'Everybody Hurts', artist: 'R.E.M.', spotifyId: 'fakeids5', albumArt: 'https://i.scdn.co/image/ab67616d0000b273b1c2d3e4f5a6b7c8d9e0f1a2', duration: '5:20', durationMs: 320000, videoId: '5rOiW_xY-kc' },
  ],
  excited: [
    { title: 'Eye of the Tiger', artist: 'Survivor', spotifyId: 'fakeide1', albumArt: 'https://i.scdn.co/image/ab67616d0000b273a1b2c3d4e5f6a7b8', duration: '4:05', durationMs: 245000, videoId: 'btPJPFnesV4' },
    { title: "Don't Stop Me Now", artist: 'Queen', spotifyId: 'fakeide2', albumArt: 'https://i.scdn.co/image/ab67616d0000b273b1c2d3e4f5a6b7c8', duration: '3:30', durationMs: 210000, videoId: 'HgzGwKwLmgM' },
    { title: 'Lose Yourself', artist: 'Eminem', spotifyId: 'fakeide3', albumArt: 'https://i.scdn.co/image/ab67616d0000b273c1d2e3f4a5b6c7d8', duration: '5:30', durationMs: 330000, videoId: '_Yhyp-_hX2s' },
    { title: 'Thunderstruck', artist: 'AC/DC', spotifyId: 'fakeide4', albumArt: 'https://i.scdn.co/image/ab67616d0000b273f1a2b3c4d5e6f7a8', duration: '4:52', durationMs: 292000, videoId: 'v2AC41dglnM' },
    { title: 'Radioactive', artist: 'Imagine Dragons', spotifyId: 'fakeide5', albumArt: 'https://i.scdn.co/image/ab67616d0000b273b2c3d4e5f6a7b8c9', duration: '3:07', durationMs: 187000, videoId: 'ktvTqknDobU' },
  ],
};

const axios     = require('axios');
const NodeCache = require('node-cache');

const tokenCache = new NodeCache({ stdTTL: 3500 });  // cache ~58 min, Spotify tokens last 60

const SPOTIFY_AUTH_URL   = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE   = 'https://api.spotify.com/v1';
const TOKEN_CACHE_KEY    = 'spotify_access_token';

// ── Token management ──────────────────────────────────────────

/**
 * Fetch (or return cached) Spotify access token via Client Credentials.
 * @returns {Promise<string>} access token
 */
async function getAccessToken() {
  const cached = tokenCache.get(TOKEN_CACHE_KEY);
  if (cached) return cached;

  const clientId     = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET must be set in .env');
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const response = await axios.post(
    SPOTIFY_AUTH_URL,
    'grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );

  const token = response.data.access_token;
  tokenCache.set(TOKEN_CACHE_KEY, token, response.data.expires_in - 60);
  console.log('[SpotifyService] New access token fetched.');
  return token;
}

/**
 * Generic authenticated GET helper.
 */
async function spotifyGet(endpoint, params = {}) {
  const token = await getAccessToken();
  const response = await axios.get(`${SPOTIFY_API_BASE}${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
    params,
  });
  return response.data;
}

// ── Public API ────────────────────────────────────────────────

/**
 * Fetch recommendations from Spotify.
 * @param {object}  params          - Spotify recommendations query params
 * @param {boolean} explicitAllowed - filter out explicit content if false
 * @returns {Array} raw Spotify track items
 */
async function getRecommendations(params, explicitAllowed = false) {
  try {
    // Spotify's /v1/recommendations endpoint is deprecated and returns 404.
    // Instead, we use /v1/search with keywords mimicking the query intent.
    const genres = (params.seed_genres || '').split(',').filter(Boolean);
    const genreQuery = genres.length > 0 ? `genre:${genres[0]}` : ''; // search works best with single primary genre
    const moodQuery = params.mood ? params.mood : '';
    
    const q = `${genreQuery} ${moodQuery}`.trim() || 'pop';
    
    const searchParams = {
      q,
      type: 'track',
      market: params.market || 'US',
    };

    const data = await spotifyGet('/search', searchParams);
    let tracks = data.tracks?.items || [];

    // Filter explicit content if user preference requires it
    if (!explicitAllowed) {
      tracks = tracks.filter(t => !t.explicit);
    }

    if (tracks.length === 0) {
      console.warn('[SpotifyService] No tracks returned for params:', params);
    }

    return tracks;
  } catch (err) {
    // Handle Spotify-specific errors
    if (err.response?.status === 401) {
      tokenCache.del(TOKEN_CACHE_KEY);  // force token refresh on next call
      throw new Error('Spotify token expired – will refresh on next request.');
    }
    if (err.response?.status === 400) {
      throw new Error(`Spotify bad request: ${JSON.stringify(err.response.data)}`);
    }
    throw err;
  }
}

/**
 * Search for an artist by name and return their Spotify ID.
 * Useful for seeding recommendations with exact artist IDs.
 * @param {string} name - artist name
 * @returns {string|null} Spotify artist ID
 */
async function searchArtist(name) {
  try {
    const data = await spotifyGet('/search', { q: name, type: 'artist', limit: 1 });
    return data.artists?.items?.[0]?.id || null;
  } catch (err) {
    console.error('[SpotifyService] searchArtist error:', err.message);
    return null;
  }
}

/**
 * Resolve an array of artist names → Spotify IDs in parallel.
 * @param {string[]} names
 * @returns {Promise<string[]>} array of valid IDs (nulls filtered out)
 */
async function resolveArtistIds(names = []) {
  const ids = await Promise.all(names.map(n => searchArtist(n)));
  return ids.filter(Boolean);
}

// ── Mobile App: getRecommendationsByMood ─────────────────────

/**
 * Get mood-based song recommendations for the mobile app.
 * Tries Spotify Search API first; falls back to curated data on failure.
 * @param {string} mood  - Detected emotion
 * @param {number} limit - Number of tracks to return
 * @returns {{ tracks: Array, source: 'spotify'|'fallback' }}
 */
async function getRecommendationsByMood(mood, limit = 10) {
  const normalizedMood = mood.toLowerCase();

  try {
    const token   = await getAccessToken();
    const queries = MOOD_SEARCH_QUERIES[normalizedMood] || MOOD_SEARCH_QUERIES['happy'];

    console.log(`[Spotify] Searching for mood: ${normalizedMood}`);

    const allTracks = [];
    const seenIds   = new Set();

    for (const query of queries) {
      const perQuery = Math.ceil(limit / queries.length) + 2;
      const response = await axios.get(`${SPOTIFY_API_BASE}/search`, {
        headers: { Authorization: `Bearer ${token}` },
        params:  { q: query, type: 'track', market: 'US' },
      });

      for (const track of (response.data.tracks?.items || [])) {
        if (!seenIds.has(track.id)) {
          seenIds.add(track.id);
          allTracks.push({
            title:       track.name,
            artist:      track.artists.map(a => a.name).join(', '),
            spotifyId:   track.id,
            albumArt:    track.album.images[0]?.url || '',
            duration:    `${Math.floor(track.duration_ms / 60000)}:${String(Math.floor((track.duration_ms % 60000) / 1000)).padStart(2, '0')}`,
            durationMs:  track.duration_ms,
            _popularity: track.popularity || 0,
          });
        }
      }

      await new Promise(r => setTimeout(r, 50));
    }

    if (allTracks.length > 0) {
      allTracks.sort((a, b) => b._popularity - a._popularity);
      const final = allTracks.slice(0, limit).map(({ _popularity, ...t }) => t);
      console.log(`[Spotify] Returning ${final.length} live tracks for mood: ${normalizedMood}`);
      return { tracks: final, source: 'spotify' };
    }
  } catch (err) {
    console.warn(`[Spotify] API error, using fallback data:`, err.message);
  }

  // Fallback: curated data with real YouTube videoIds
  console.log(`[Spotify] Using fallback data for mood: ${normalizedMood}`);
  const fallback = FALLBACK_DATA[normalizedMood] || FALLBACK_DATA['happy'];
  return { tracks: fallback.slice(0, limit), source: 'fallback' };
}

module.exports = { getAccessToken, getRecommendations, getRecommendationsByMood, searchArtist, resolveArtistIds };

/**
 * services/youtubeService.js
 * YouTube Data API v3 — find official music videos for tracks.
 * Ported from the SentiVibe mobile repo with improvements.
 */

const axios = require('axios');

const EXCLUDE_KEYWORDS = [
  'remix', 'live', 'cover', 'karaoke', 'instrumental',
  'slowed', 'reverb', 'reaction', 'tutorial', 'lesson',
  'behind the scenes', 'making of', '8d audio',
];

/**
 * Search YouTube for an official music video.
 * @param {string} title  - Song title
 * @param {string} artist - Artist name
 * @returns {{ videoId, youtubeTitle, thumbnail } | null}
 */
async function searchVideo(title, artist) {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey || apiKey === 'YOUR_YOUTUBE_API_KEY_HERE') {
    console.warn('[YouTube] No API key — skipping search for:', title);
    return null;
  }

  try {
    const query = `${title} ${artist} official music video`;

    const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params: {
        part: 'snippet',
        q: query,
        type: 'video',
        videoCategoryId: '10',  // Music
        maxResults: 5,
        key: apiKey,
        videoEmbeddable: 'true',
      },
    });

    const items = response.data.items || [];
    if (items.length === 0) return null;

    // Score results — prefer VEVO / official channels
    const scored = items.map((item) => {
      const vTitle   = (item.snippet.title || '').toLowerCase();
      const vChannel = (item.snippet.channelTitle || '').toLowerCase();
      let score = 0;

      if (vChannel.includes('vevo') || vChannel.includes(artist.toLowerCase().split(' ')[0])) score += 10;
      if (vTitle.includes('official')) score += 5;
      if (vTitle.includes('music video')) score += 3;
      if (vTitle.includes('mv')) score += 2;
      if (vTitle.includes(title.toLowerCase())) score += 3;

      for (const kw of EXCLUDE_KEYWORDS) {
        if (vTitle.includes(kw)) { score -= 15; break; }
      }

      return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0].item;

    return {
      videoId:      best.id.videoId,
      youtubeTitle: best.snippet.title,
      thumbnail:    best.snippet.thumbnails.high?.url ||
                   best.snippet.thumbnails.medium?.url ||
                   best.snippet.thumbnails.default?.url,
    };
  } catch (err) {
    console.error('[YouTube] Search error for', title, ':', err.message);
    return null;
  }
}

/**
 * Find YouTube videos for an array of tracks (sequential to respect rate limits).
 * @param {Array<{title, artist}>} tracks
 * @returns {Promise<Array<{videoId, youtubeTitle, thumbnail} | null>>}
 */
async function findVideosForTracks(tracks) {
  const results = [];
  for (const track of tracks) {
    results.push(await searchVideo(track.title, track.artist));
    if (results.length < tracks.length) {
      await new Promise(r => setTimeout(r, 100));
    }
  }
  return results;
}

module.exports = { searchVideo, findVideosForTracks };

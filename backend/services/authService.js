/**
 * services/authService.js
 * Spotify OAuth — Authorization Code Flow (server-side token swap & refresh).
 * Keeps CLIENT_SECRET on the server, never in the mobile app.
 */

const axios = require('axios');

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REDIRECT_URI      = 'sentivibe://spotify-callback';

/**
 * Exchange an authorization code for access + refresh tokens.
 * @param {string} code  - Auth code from Spotify OAuth redirect
 */
async function swapToken(code) {
  const params = new URLSearchParams({
    grant_type:    'authorization_code',
    code,
    redirect_uri:  REDIRECT_URI,
    client_id:     process.env.SPOTIFY_CLIENT_ID,
    client_secret: process.env.SPOTIFY_CLIENT_SECRET,
  });

  const response = await axios.post(SPOTIFY_TOKEN_URL, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  return response.data;
}

/**
 * Refresh an expired access token using the refresh token.
 * @param {string} refresh_token
 */
async function refreshToken(refresh_token) {
  const params = new URLSearchParams({
    grant_type:    'refresh_token',
    refresh_token,
    client_id:     process.env.SPOTIFY_CLIENT_ID,
    client_secret: process.env.SPOTIFY_CLIENT_SECRET,
  });

  const response = await axios.post(SPOTIFY_TOKEN_URL, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  return response.data;
}

module.exports = { swapToken, refreshToken };

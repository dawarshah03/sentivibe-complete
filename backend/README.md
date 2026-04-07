# SentiVibe Backend

> **Where Mood Meets Media** – Backend for an intelligent emotional companion + mood-based music recommender.

## Architecture

```
React Native App
       │
       ▼
Node.js (Express) – port 5000
├── POST /api/chat        → Python AI (Flask) → Ollama (llama3) + FAISS RAG
├── POST /api/recommend   → Spotify Recommendations API
└── POST /api/feedback    → In-memory user profile update
```

## Prerequisites

| Tool | Purpose | Install |
|------|---------|---------|
| Node.js ≥ 18 | Backend runtime | [nodejs.org](https://nodejs.org) |
| Python ≥ 3.10 | AI service | [python.org](https://python.org) |
| Ollama | Local LLM runtime | [ollama.com](https://ollama.com) |
| llama3 model | LLM | `ollama pull llama3` |
| Spotify App | Music API | [developer.spotify.com](https://developer.spotify.com/dashboard) |

## Quick Start

### 1. Spotify credentials
Create an app at [developer.spotify.com](https://developer.spotify.com/dashboard) and paste your keys into `backend/.env`:
```env
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
```

### 2. Start Ollama + LLaMA 3
```bash
ollama serve          # in one terminal
ollama pull llama3    # first time only
```

### 3. Start the Python AI service
```bash
cd python-ai
pip install -r requirements.txt
python ai_server.py
# Listening on http://localhost:8000
```

### 4. Start the Node.js backend
```bash
cd backend
npm install
npm run dev
# Listening on http://localhost:5000
```

---

## API Reference

### `POST /api/chat`
Chat with the emotional companion.

**Request**
```json
{ "userId": "user1", "message": "I feel really stressed today" }
```
**Response**
```json
{ "reply": "That sounds really heavy. What's been weighing on you the most?", "detectedEmotion": "anxious" }
```

---

### `POST /api/recommend`
Get mood-based Spotify recommendations.

**Request**
```json
{
  "userId": "user1",
  "mood": "sad",
  "context": { "timeOfDay": "evening", "activity": "relax" }
}
```
**Response**
```json
{
  "tracks": [
    {
      "spotifyId": "3n3Ppam7vgaVa1iaRUIOKE",
      "title": "Someone Like You",
      "artist": "Adele",
      "albumArt": "https://...",
      "previewUrl": "https://..."
    }
  ],
  "mood": "sad",
  "audioFeatures": { "target_valence": 0.2, "target_energy": 0.25, "target_tempo": 70 }
}
```

---

### `POST /api/feedback`
Record a track interaction.

**Request**
```json
{ "userId": "user1", "trackId": "3n3Ppam7vgaVa1iaRUIOKE", "action": "like", "mood": "sad" }
```
**Response**
```json
{ "success": true, "message": "Track ... marked as like for user ..." }
```

---

## Project Structure

```
backend/
├── server.js              # Express entry point
├── ai_client.js           # Node → Python bridge
├── .env                   # Credentials (not committed)
├── routes/
│   ├── chat.js
│   ├── recommend.js
│   └── feedback.js
├── controllers/
│   ├── chatController.js
│   ├── recommendController.js
│   └── feedbackController.js
├── services/
│   ├── spotifyService.js  # OAuth token caching + API
│   └── userService.js     # In-memory user profiles
└── utils/
    ├── moodMapping.js     # Mood → Spotify audio features
    └── scoring.js         # Track re-ranking

python-ai/
├── ai_server.py           # Flask server (POST /chat)
├── rag.py                 # FAISS + SentenceTransformers
└── prompts.py             # LLM system prompt builder
```

## Supported Moods
`happy` · `sad` · `calm` · `angry` · `anxious` · `excited` · `lonely` · `focused` · `romantic`

## How Personalisation Works
1. Every chat turn stores an interaction memory in the user's FAISS index
2. On the next turn, the top-3 relevant memories are retrieved and injected into the LLM prompt
3. Liked/skipped tracks boost or demote future recommendations via the scoring module

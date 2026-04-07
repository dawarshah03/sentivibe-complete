# 🎵 SentiVibe - Full Project Guide

Welcome to the SentiVibe project! This guide explains what this project is, how its different pieces fit together, and exactly how to run everything properly.

## 🏗️ Architecture Overview

The SentiVibe project is composed of three main parts that talk to each other:

1. **📱 Frontend (`/mobile`)**: A React Native mobile app.
2. **⚙️ Main Backend (`/backend`)**: A Node.js (Express) server that acts as the grand orchestrator of data.
3. **🧠 AI Microservice (`/python-ai`)**: A Python-based AI engine running local LLaMA 3 models.

### Flow of Information:
**Mobile App** ➡️ sends requests to ➡️ **Node.js Backend** ➡️ fetches from ➡️ **Python AI** OR **Spotify/YouTube APIs**.

---

## 📂 1. The React Native Mobile App (`/mobile`)

This is the user interface. It’s built using React Native and TypeScript.

- **Role**: Displays the chat interface, music recommendations, and handles Spotify authentication.
- **Key files**: 
  - `src/services/api.ts`: Functions that send HTTP requests (like fetching recommendations or chatbots) to the Node.js backend.
  - Currently, it relies on reaching your backend at `http://10.0.2.2:5000/api` (which is the special IP that the Android Emulator uses to talk to your computer's `localhost`).

---

## 📂 2. The Node.js Backend (`/backend`)
Running on **Port 5000**.

This is the "middleman" server. It's written in JavaScript and uses the Express framework.

- **Role**: 
  - Receives requests from the mobile app.
  - Talks to the Spotify API and YouTube API to fetch mood-based music and music videos.
  - Talks to the Python AI server for chatbot conversations.
  - Merges Spotify and YouTube data and sends it back to the mobile app.
- **Key files**:
  - `server.js`: The main entry point that defines all API routes (`/api/recommendations`, `/api/chat`).
  - `services/spotifyService.js`, `youtubeService.js`, `authService.js`: Code that talks securely to external APIs.

---

## 📂 3. The Python AI Microservice (`/python-ai`)
Running on **Port 8000**.

This is your intelligence engine. It runs locally using Flask (a Python web framework), Ollama (for running open-source LLMs), and FAISS (for memory retrieval).

- **Role**: 
  - Answers chat messages by using the `llama3` artificial intelligence model.
  - Uses **RAG (Retrieval-Augmented Generation)** to remember past conversations. It saves notes about the user's mood into a local database (using FAISS) so the bot sounds human and personalized over time.
- **Key files**:
  - `ai_server.py`: The main Flask server that exposes the `/chat` endpoint.
  - `rag.py`: Handles memory (saving and retrieving past conversation context).
  - `prompts.py`: Tells LLaMA 3 how to respond (its personality).

---

## 🚀 How to Run the Project Correctly

I noticed you're encountering the `Cannot find path` error. This is because **you are already inside the `Emotion Detector` folder in your terminal**. 

When you type `cd "Emotion Detector\mobile"`, the computer tries to look for an "Emotion Detector" folder *inside* the "Emotion Detector" folder. 

**Here is the exact way to start everything up:**

### Step 1: Start the Python AI
Open a PowerShell terminal and run:
```powershell
# Go directly to the exact absolute folder path:
cd "C:\Users\MY PC\Desktop\Emotion Detector\python-ai"
# Start the AI server
python ai_server.py
```
*(Make sure Ollama is open and running in your Windows background so the AI can function!)*

### Step 2: Start the Node.js Backend
Open a **second** PowerShell terminal and run:
```powershell
# Go directly to the backend folder:
cd "C:\Users\MY PC\Desktop\Emotion Detector\backend"
# Start the server with live-reloading
npm run dev
```

### Step 3: Start the React Native App
Open a **third** PowerShell terminal and run:
```powershell
# Go directly to the mobile folder:
cd "C:\Users\MY PC\Desktop\Emotion Detector\mobile"
# Start the Metro bundler
npx react-native start
```

### Step 4: Launch the App on Android (Requires Android Studio)
Open a **fourth** PowerShell terminal and run:
```powershell
# Make sure you are in the mobile directory:
cd "C:\Users\MY PC\Desktop\Emotion Detector\mobile"
# Build and run the app
npx react-native run-android
```
> **⚠️ Important Requirement:** `npx react-native run-android` will only work if you have **Android Studio** installed, an Android Emulator running, or a physical Android phone plugged in with USB Debugging enabled.

---

## 🛠️ Summary of API Endpoints

If you want to understand how the apps communicate, here are the main routes exposed by the Node.js Backend (`http://localhost:5000`):

- `GET /api/health`: Mobile app uses this to verify the server is alive on startup.
- `GET /api/recommendations?mood=happy`: Tells Spotify/YouTube to get "happy" music.
- `POST /api/chat`: Takes user messages, forwards them to the Python AI, and returns natural language responses along with detected emotions.
- `/api/auth/...`: Handles the Spotify login process for the user.

Enjoy building SentiVibe! 🎉

const axios = require('axios');
async function runTest() {
  console.log('?? 1. Testing AI Chat...');
  try {
    const chatRes = await axios.post('http://localhost:5000/api/chat', { userId: 'test-user', message: 'I feel amazing today!' }, { timeout: 90000 });
    console.log('? AI Reply:', chatRes.data.reply);
    console.log('? Emotion Detected:', chatRes.data.detectedEmotion);
    
    console.log('\n?? 2. Testing Spotify Recommendations for mood:', chatRes.data.detectedEmotion);
    const recRes = await axios.post('http://localhost:5000/api/recommend', { userId: 'test-user', mood: chatRes.data.detectedEmotion });
    console.log('? Got', recRes.data.tracks.length, 'tracks from Spotify!');
    console.log('First track:', recRes.data.tracks[0].name, 'by', recRes.data.tracks[0].artist);
    
    console.log('\n?? ALL TESTS PASSED!');
  } catch(e) {
    console.error('? Test failed:', e.response ? e.response.data : e.message);
  }
}
runTest();

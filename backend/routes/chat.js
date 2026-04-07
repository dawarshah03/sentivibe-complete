/**
 * routes/chat.js
 * POST /api/chat  –  forward user message to Python AI service
 */

const express = require('express');
const router  = express.Router();
const { handleChat } = require('../controllers/chatController');

router.post('/', handleChat);

module.exports = router;

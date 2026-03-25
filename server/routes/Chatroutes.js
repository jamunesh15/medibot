const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
	sendMessage,
	getHistory,
	clearHistory,
	getSessions,
	createSession,
	getSessionHistory
} = require('../controllers/Chatcontroller');

// All routes are protected — user must be logged in
router.use(protect);

// POST /api/chat/send
router.post('/send', sendMessage);

// GET /api/chat/sessions
router.get('/sessions', getSessions);

// POST /api/chat/session
router.post('/session', createSession);

// GET  /api/chat/history
router.get('/history', getHistory);

// GET /api/chat/history/:chatId
router.get('/history/:chatId', getSessionHistory);

// DELETE /api/chat/clear
router.delete('/clear', clearHistory);

module.exports = router;
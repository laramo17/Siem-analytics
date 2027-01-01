const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Against brute force: 10 failed attempts per address every 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
});

router.post('/signup', limiter, authController.signup);
router.post('/login', limiter, authController.login);
router.get('/me', authMiddleware, authController.me);
router.put('/me', limiter, authMiddleware, authController.updatePassword);

module.exports = router;

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/authMiddleware');

// Signup & login
router.post('/signup', authController.signup);
router.post('/login', authController.login);

// NEW: Token verification endpoint
router.post('/verify-token', (req, res) => {
  const token = req.body.token || req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ valid: true, user: decoded });
  } catch (err) {
    console.error('Token verification error:', err);
    res.status(401).json({ valid: false, message: 'Invalid token' });
  }
});

// Authenticated profile routes
router.get('/me', authMiddleware, authController.me);
router.put('/me', authMiddleware, authController.updateMe);

module.exports = router;

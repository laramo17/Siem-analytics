const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Expects "Authorization: Bearer <token>" and puts the account in req.user
module.exports = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Please log in' });
  }

  req.user = await User.findByPk(payload.id);
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  next();
};

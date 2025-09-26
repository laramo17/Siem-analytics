// backend/middleware/authMiddleware.js
// const jwt = require('jsonwebtoken');
// const User = require('../models/User'); // your User model

// module.exports = async (req, res, next) => {
//   try {
//     const authHeader = req.headers['authorization'];
//     if (!authHeader) return res.status(401).json({ message: 'No token provided' });

//     const token = authHeader.split(' ')[1]; // "Bearer <token>"
//     if (!token) return res.status(401).json({ message: 'Invalid token format' });

//     const decoded = jwt.verify(token, process.env.JWT_SECRET); // make sure JWT_SECRET is set
//     const user = await User.findByPk(decoded.id); // adjust depending on your token payload
//     if (!user) return res.status(401).json({ message: 'User not found' });

//     req.user = user; // attach user to request
//     next();
//   } catch (err) {
//     console.error('Auth error:', err);
//     return res.status(401).json({ message: 'Unauthorized' });
//   }
// };


// const jwt = require('jsonwebtoken');

// module.exports = (req, res, next) => {
//   const authHeader = req.headers['authorization'];
//   if (!authHeader) return res.status(401).json({ error: 'No token provided' });

//   const token = authHeader.split(' ')[1]; // Bearer <token>
//   if (!token) return res.status(401).json({ error: 'Malformed token' });

//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey'); // <--- SECRET HERE
//     req.user = decoded; // attach user info to request
//     next();
//   } catch (err) {
//     console.error('Auth error:', err.message);
//     return res.status(401).json({ error: 'Invalid token' });
//   }
// };





const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });

  const token = authHeader.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ error: 'Malformed token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;  // <-- important
    next();
  } catch (err) {
    console.error('Token verification error:', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
};


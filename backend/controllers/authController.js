const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { UniqueConstraintError } = require('sequelize');
const User = require('../models/User');

const { JWT_SECRET } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is missing. Add it to your .env file.');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_RULE = 'The password must have at least 8 characters (72 bytes at most)';

const isText = (value) => typeof value === 'string' && value !== '';
// bcrypt ignores everything after 72 bytes
const isValidPassword = (value) => isText(value) && value.length >= 8 && Buffer.byteLength(value) <= 72;
const createToken = (user) => jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1h' });

exports.signup = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isText(email) || email.length > 255 || !EMAIL.test(email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }
  if (!isValidPassword(password)) return res.status(400).json({ error: PASSWORD_RULE });

  try {
    const user = await User.create({ email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: createToken(user) });
  } catch (err) {
    if (!(err instanceof UniqueConstraintError)) throw err;
    res.status(409).json({ error: 'This email already has an account' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isText(email) || !isText(password)) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  res.json({ token: createToken(user) });
};

exports.me = (req, res) => {
  res.json({ id: req.user.id, email: req.user.email });
};

exports.updatePassword = async (req, res) => {
  const { currentPassword, password } = req.body ?? {};
  if (!isText(currentPassword) || !(await bcrypt.compare(currentPassword, req.user.password))) {
    return res.status(403).json({ error: 'The current password is wrong' });
  }
  if (!isValidPassword(password)) return res.status(400).json({ error: PASSWORD_RULE });

  await req.user.update({ password: await bcrypt.hash(password, 10) });
  res.json({ message: 'Password updated' });
};

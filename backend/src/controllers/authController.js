const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });

const register = async (req, res) => {
  const { fullName, email, password } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(400).json({ message: 'User already exists' });
  }

  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationExpires = Date.now() + 1000 * 60 * 60 * 24; // 24h

  const user = await User.create({
    fullName,
    email,
    password,
    verificationToken,
    verificationExpires
  });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: email,
    subject: 'Verify your Pizza Shop account',
    text: `Click to verify: ${verifyUrl}`
  });

  res.status(201).json({ message: 'Registered. Please verify your email.' });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: 'Invalid credentials' });

  const match = await user.comparePassword(password);
  if (!match) return res.status(400).json({ message: 'Invalid credentials' });

  if (!user.emailVerified) {
    return res.status(401).json({ message: 'Email not verified' });
  }

  const token = signToken(user);
  res.json({ token, user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role } });
};

const verifyEmail = async (req, res) => {
  const { token } = req.params;
  const user = await User.findOne({
    verificationToken: token,
    verificationExpires: { $gt: Date.now() }
  });

  if (!user) return res.status(400).json({ message: 'Invalid or expired token' });

  user.emailVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;
  await user.save();

  res.json({ message: 'Email verified' });
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(200).json({ message: 'If user exists, email sent' });

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetToken = resetToken;
  user.resetExpires = Date.now() + 1000 * 60 * 30; // 30m
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: email,
    subject: 'Reset your Pizza Shop password',
    text: `Reset your password: ${resetUrl}`
  });

  res.json({ message: 'Reset instructions sent' });
};

const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;
  const user = await User.findOne({
    resetToken: token,
    resetExpires: { $gt: Date.now() }
  });

  if (!user) return res.status(400).json({ message: 'Invalid or expired token' });

  user.password = password;
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();

  res.json({ message: 'Password updated' });
};

const me = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  res.json({ user });
};

module.exports = { register, login, verifyEmail, forgotPassword, resetPassword, me };





const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const passport = require('../config/passport');
const { User, ParentProfile, SitterProfile } = require('../models');

const router = express.Router();

// FR1 — register as parent or sitter
router.post('/register', async (req, res) => {
  const { role, name, email, password, ...rest } = req.body;

  if (!['parent', 'sitter'].includes(role)) {
    return res.status(400).json({ error: 'role must be "parent" or "sitter"' });
  }
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (role === 'parent' && (!rest.address || !rest.phone)) {
    return res.status(400).json({ error: 'Address and phone are required for parent accounts' });
  }
  if (role === 'sitter' && (!Number.isFinite(Number(rest.hourlyRate)) || Number(rest.hourlyRate) <= 0 || !rest.serviceArea)) {
    return res.status(400).json({ error: 'A positive hourly rate and service area are required for sitter accounts' });
  }

  const Model = role === 'parent' ? ParentProfile : SitterProfile;
  const profileFields = role === 'parent'
    ? { address: rest.address, phone: rest.phone }
    : { hourlyRate: Number(rest.hourlyRate), serviceArea: rest.serviceArea, bio: rest.bio, availability: rest.availability };

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await Model.create({ name: name.trim(), email: email.trim(), passwordHash, ...profileFields });
    const result = { id: user._id, role: user.role };
    // In production, deliver this token through the configured email provider.
    if (process.env.NODE_ENV !== 'production') {
      result.verificationToken = jwt.sign({ id: user._id, purpose: 'email-verification' }, process.env.JWT_SECRET, { expiresIn: '24h' });
    }
    res.status(201).json(result);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    res.status(400).json({ error: err.message });
  }
});

// FR1 — confirm email via token sent at registration
router.post('/verify-email', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Verification token is required' });
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(400).json({ error: 'Invalid or expired verification token' });
  }
  if (payload.purpose !== 'email-verification') return res.status(400).json({ error: 'Invalid verification token' });
  const user = await User.findByIdAndUpdate(payload.id, { emailVerified: true }, { new: true });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ emailVerified: user.emailVerified });
});

// FR2 — login: passport's 'local' strategy checks email/password against
// the DB (see config/passport.js), then we issue a JWT for subsequent requests
router.post('/login', (req, res, next) => {
  passport.authenticate('local', { session: false }, (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ error: info?.message || 'Invalid credentials' });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role });
  })(req, res, next);
});

// FR3 — request password reset (sends a reset token by email in practice)
router.post('/forgot-password', async (req, res) => {
  const response = { message: 'If that email exists, a reset link has been sent' };
  const email = typeof req.body.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const user = email ? await User.findOne({ email }) : null;
  // Local development can exercise the flow; production must deliver this via an email provider.
  if (user && process.env.NODE_ENV !== 'production') {
    response.resetToken = jwt.sign({ id: user._id, purpose: 'password-reset' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }
  res.json(response);
});

// FR3 — complete password reset
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(400).json({ error: 'Invalid or expired reset token' });
  }
  if (payload.purpose !== 'password-reset') return res.status(400).json({ error: 'Invalid reset token' });
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const user = await User.findByIdAndUpdate(payload.id, { passwordHash });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'Password updated' });
});

module.exports = router;

const express = require('express');
const { User, SitterProfile, Booking, Payment } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/auth');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

// FR18 — list/search all users
router.get('/users', async (req, res) => {
  const { role, status } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  const users = await User.find(filter).select('-passwordHash');
  res.json(users);
});

// FR5 — approve a sitter (since we skipped document upload, admin verifies manually off-platform)
router.patch('/sitters/:id/verify', async (req, res) => {
  const sitter = await SitterProfile.findByIdAndUpdate(
    req.params.id,
    { verificationStatus: 'verified' },
    { new: true }
  );
  if (!sitter) return res.status(404).json({ error: 'Sitter not found' });
  res.json(sitter);
});

router.patch('/sitters/:id/reject', async (req, res) => {
  const sitter = await SitterProfile.findByIdAndUpdate(
    req.params.id,
    { verificationStatus: 'unverified' },
    { new: true }
  );
  if (!sitter) return res.status(404).json({ error: 'Sitter not found' });
  res.json(sitter);
});

// FR18 — suspend or reinstate a user
router.patch('/users/:id/suspend', async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: 'suspended' }, { new: true }).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.patch('/users/:id/reinstate', async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: 'active' }, { new: true }).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// FR18 — oversight: all bookings / payments, with simple filters
router.get('/bookings', async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};
  const bookings = await Booking.find(filter).sort({ date: -1 });
  res.json(bookings);
});

router.get('/payments', async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};
  const payments = await Payment.find(filter).sort({ createdAt: -1 });
  res.json(payments);
});

module.exports = router;

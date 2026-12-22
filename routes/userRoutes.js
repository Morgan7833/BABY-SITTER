const express = require('express');
const { User } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/auth');

const router = express.Router();

// FR3 — get my own profile
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// FR3 — update my own profile (works for either role; Mongoose only
// validates whichever fields apply to that document's role)
router.patch('/me', requireAuth, async (req, res) => {
  const allowedFields = req.user.role === 'parent'
    ? ['name', 'address', 'phone']
    : req.user.role === 'sitter'
      ? ['name', 'bio', 'hourlyRate', 'serviceArea']
      : ['name'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true })
    .select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// --- Parent: manage children one at a time, instead of replacing the whole array ---

// Add a child
router.post('/me/children', requireAuth, requireRole('parent'), async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $push: { children: req.body } },
    { new: true, runValidators: true }
  ).select('-passwordHash');
  res.status(201).json(user.children[user.children.length - 1]);
});

// Update one child
router.patch('/me/children/:childId', requireAuth, requireRole('parent'), async (req, res) => {
  const user = await User.findOne({ _id: req.user.id, 'children._id': req.params.childId });
  if (!user) return res.status(404).json({ error: 'Child not found' });

  const child = user.children.id(req.params.childId);
  Object.assign(child, req.body);
  await user.save();
  res.json(child);
});

// Remove a child
router.delete('/me/children/:childId', requireAuth, requireRole('parent'), async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $pull: { children: { _id: req.params.childId } } },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.status(204).send();
});

// --- Sitter: manage weekly availability slots one at a time ---

// Add a slot
router.post('/me/availability', requireAuth, requireRole('sitter'), async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $push: { availability: req.body } },
    { new: true, runValidators: true }
  );
  res.status(201).json(user.availability[user.availability.length - 1]);
});

// Remove a slot
router.delete('/me/availability/:slotId', requireAuth, requireRole('sitter'), async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $pull: { availability: { _id: req.params.slotId } } },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.status(204).send();
});

module.exports = router;

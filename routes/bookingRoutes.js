const express = require('express');
const { Booking, SitterProfile } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { validateBookingInput, bookingCost, weekdayForDate } = require('../utils/booking');

const router = express.Router();

// Helper: true if the sitter already has an accepted booking that overlaps this window
async function hasOverlap(sitterId, date, startTime, endTime, excludeBookingId) {
  const query = {
    sitter: sitterId,
    date,
    status: 'accepted',
    startTime: { $lt: endTime },
    endTime: { $gt: startTime }
  };
  if (excludeBookingId) query._id = { $ne: excludeBookingId };
  return Boolean(await Booking.findOne(query));
}

// FR9 — parent submits a booking request
router.post('/', requireAuth, requireRole('parent'), async (req, res) => {
  const { sitterId, date, startTime, endTime, childrenCount } = req.body;

  const inputError = validateBookingInput({ date, startTime, endTime, childrenCount });
  if (inputError) return res.status(400).json({ error: inputError });

  const sitter = await SitterProfile.findOne({ _id: sitterId, verificationStatus: 'verified' });
  if (!sitter) return res.status(404).json({ error: 'Sitter not found or not verified' });

  if (await hasOverlap(sitterId, date, startTime, endTime)) {
    return res.status(409).json({ error: 'Sitter is already booked for part of this window' });
  }

  const slotMatches = sitter.availability.some(slot => slot.day === weekdayForDate(date) && slot.startTime <= startTime && slot.endTime >= endTime);
  if (sitter.availability.length && !slotMatches) {
    return res.status(409).json({ error: 'The sitter is not available for that day and time' });
  }
  const totalCost = bookingCost(startTime, endTime, sitter.hourlyRate);

  const booking = await Booking.create({
    parent: req.user.id,
    sitter: sitterId,
    date,
    startTime,
    endTime,
    childrenCount,
    totalCost
  });

  res.status(201).json(booking);
});

// FR10 — sitter accepts a request (re-checks overlap in case two requests raced each other)
router.patch('/:id/accept', requireAuth, requireRole('sitter'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, sitter: req.user.id, status: 'requested' });
  if (!booking) return res.status(404).json({ error: 'Booking not found or not pending' });

  if (await hasOverlap(booking.sitter, booking.date, booking.startTime, booking.endTime, booking._id)) {
    return res.status(409).json({ error: 'This would overlap another accepted booking' });
  }

  booking.status = 'accepted';
  await booking.save();
  res.json(booking);
});

// FR10 — sitter declines a request
router.patch('/:id/decline', requireAuth, requireRole('sitter'), async (req, res) => {
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, sitter: req.user.id, status: 'requested' },
    { status: 'declined' },
    { new: true }
  );
  if (!booking) return res.status(404).json({ error: 'Booking not found or not pending' });
  res.json(booking);
});

// FR11 — either party cancels within policy
router.patch('/:id/cancel', requireAuth, requireRole('parent', 'sitter'), async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    $or: [{ parent: req.user.id }, { sitter: req.user.id }],
    status: { $in: ['requested', 'accepted'] }
  });
  if (!booking) return res.status(404).json({ error: 'Booking not found or not cancellable' });

  booking.status = 'cancelled';
  await booking.save();
  res.json(booking);
});

// FR9/FR11 — booking history for the logged-in user
router.get('/', requireAuth, async (req, res) => {
  const filter = req.user.role === 'parent' ? { parent: req.user.id } : { sitter: req.user.id };
  const bookings = await Booking.find(filter).sort({ date: -1 });
  res.json(bookings);
});

// View a single booking (either participant only)
router.get('/:id', requireAuth, async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    $or: [{ parent: req.user.id }, { sitter: req.user.id }]
  });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  res.json(booking);
});

// Sitter marks a completed booking (triggers payment release — see paymentRoutes)
router.patch('/:id/complete', requireAuth, requireRole('sitter'), async (req, res) => {
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, sitter: req.user.id, status: 'accepted' },
    { status: 'completed' },
    { new: true }
  );
  if (!booking) return res.status(404).json({ error: 'Booking not found or not in progress' });
  res.json(booking);
});

module.exports = router;

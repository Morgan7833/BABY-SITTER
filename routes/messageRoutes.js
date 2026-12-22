const express = require('express');
const { Booking, Message } = require('../models');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

async function assertParticipant(bookingId, userId) {
  return Booking.findOne({ _id: bookingId, $or: [{ parent: userId }, { sitter: userId }] });
}

// FR16 — view the message thread for a booking
router.get('/bookings/:bookingId/messages', requireAuth, async (req, res) => {
  const booking = await assertParticipant(req.params.bookingId, req.user.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const messages = await Message.find({ booking: booking._id }).sort({ createdAt: 1 });
  res.json(messages);
});

// FR16 — send a message in that thread
router.post('/bookings/:bookingId/messages', requireAuth, async (req, res) => {
  const booking = await assertParticipant(req.params.bookingId, req.user.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const receiver = req.user.id === String(booking.parent) ? booking.sitter : booking.parent;

  const message = await Message.create({
    booking: booking._id,
    sender: req.user.id,
    receiver,
    content: req.body.content
  });

  res.status(201).json(message);
});

module.exports = router;

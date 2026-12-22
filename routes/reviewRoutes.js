const express = require('express');
const { Booking, Review, SitterProfile } = require('../models');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

// FR15 — leave a review tied to a completed booking
router.post('/bookings/:bookingId/reviews', requireAuth, async (req, res) => {
  const { rating, comment } = req.body;

  const booking = await Booking.findOne({
    _id: req.params.bookingId,
    status: 'completed',
    $or: [{ parent: req.user.id }, { sitter: req.user.id }]
  });
  if (!booking) return res.status(404).json({ error: 'Booking not found or not completed' });

  const revieweeId = req.user.id === String(booking.parent) ? booking.sitter : booking.parent;

  try {
    const review = await Review.create({
      booking: booking._id,
      reviewer: req.user.id,
      reviewee: revieweeId,
      rating,
      comment
    });

    // Keep the sitter's denormalized rating fields in sync when the sitter is being reviewed
    if (req.user.role === 'parent') {
      const sitter = await SitterProfile.findById(revieweeId);
      const newCount = sitter.ratingCount + 1;
      const newAverage = (sitter.ratingAverage * sitter.ratingCount + rating) / newCount;
      sitter.ratingCount = newCount;
      sitter.ratingAverage = Math.round(newAverage * 10) / 10;
      await sitter.save();
    }

    res.status(201).json(review);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'You already reviewed this booking' });
    res.status(400).json({ error: err.message });
  }
});

// FR8 — reviews received by a sitter (shown on their profile)
router.get('/sitters/:sitterId/reviews', async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.sitterId }).sort({ createdAt: -1 });
  res.json(reviews);
});

module.exports = router;

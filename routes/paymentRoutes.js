const express = require('express');
const { Booking, Payment } = require('../models');
const { requireAuth, requireRole } = require('../middlewares/auth');

const COMMISSION_RATE = 0.15; // admin-configurable later

const router = express.Router();

// FR12 — parent pays for an accepted booking (funds are held, not released yet)
router.post('/bookings/:bookingId/pay', requireAuth, requireRole('parent'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, parent: req.user.id, status: 'accepted' });
  if (!booking) return res.status(404).json({ error: 'Booking not found or not ready for payment' });

  // TODO: call the payment gateway (e.g. Stripe) here and get a real gatewayReference
  const amount = booking.totalCost;
  const commission = Math.round(amount * COMMISSION_RATE * 100) / 100;
  const payoutAmount = Math.round((amount - commission) * 100) / 100;

  const payment = await Payment.create({
    booking: booking._id,
    amount,
    commission,
    payoutAmount,
    status: 'held',
    gatewayReference: 'TODO-gateway-ref'
  });

  res.status(201).json(payment);
});

// FR13 — release funds once the booking is marked complete
router.post('/:id/release', requireAuth, requireRole('admin'), async (req, res) => {
  const payment = await Payment.findById(req.params.id).populate('booking');
  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  if (payment.booking.status !== 'completed') {
    return res.status(409).json({ error: 'Booking is not marked complete yet' });
  }

  payment.status = 'released';
  await payment.save();
  // TODO: trigger actual payout transfer to the sitter via the gateway
  res.json(payment);
});

// FR14 — refund a held or released payment
router.post('/:id/refund', requireAuth, requireRole('admin'), async (req, res) => {
  const payment = await Payment.findByIdAndUpdate(
    req.params.id,
    { status: 'refunded' },
    { new: true }
  );
  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  // TODO: call the gateway's refund endpoint
  res.json(payment);
});

// FR14 — view my transaction history
router.get('/', requireAuth, async (req, res) => {
  const bookingFilter = req.user.role === 'parent' ? { parent: req.user.id } : { sitter: req.user.id };
  const bookings = await Booking.find(bookingFilter).select('_id');
  const payments = await Payment.find({ booking: { $in: bookings.map(b => b._id) } }).sort({ createdAt: -1 });
  res.json(payments);
});

module.exports = router;

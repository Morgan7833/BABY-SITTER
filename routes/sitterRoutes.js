const express = require('express');
const { SitterProfile } = require('../models');

const router = express.Router();

// FR6, FR7 — search verified sitters, filtered by location/rate/experience/day
router.get('/', async (req, res) => {
  const { location, maxRate, minRating, day } = req.query;

  const query = { verificationStatus: 'verified', status: 'active' };
  if (location) query.serviceArea = new RegExp(location, 'i');
  if (maxRate) query.hourlyRate = { $lte: Number(maxRate) };
  if (minRating) query.ratingAverage = { $gte: Number(minRating) };
  if (day) query['availability.day'] = day;

  const sitters = await SitterProfile
    .find(query)
    .select('-passwordHash')
    .sort({ ratingAverage: -1 });

  res.json(sitters);
});

// FR8 — view one sitter's full profile
router.get('/:id', async (req, res) => {
  const sitter = await SitterProfile.findOne({
    _id: req.params.id,
    verificationStatus: 'verified'
  }).select('-passwordHash');

  if (!sitter) return res.status(404).json({ error: 'Sitter not found' });
  res.json(sitter);
});

module.exports = router;

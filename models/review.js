const mongoose = require('mongoose');
const { Schema } = mongoose;

const reviewSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  reviewer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: Schema.Types.ObjectId, ref: 'User', required: true },

  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String }

}, { timestamps: true });

// A user can only leave one review per booking
reviewSchema.index({ booking: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);

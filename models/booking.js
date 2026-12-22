const mongoose = require('mongoose');
const { Schema } = mongoose;

const bookingSchema = new Schema({
  parent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sitter: { type: Schema.Types.ObjectId, ref: 'User', required: true },

  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // "18:00"
  endTime: { type: String, required: true },   // "22:00"
  childrenCount: { type: Number, required: true, default: 1 },

  status: {
    type: String,
    enum: ['requested', 'accepted', 'declined', 'cancelled', 'completed'],
    default: 'requested'
  },

  totalCost: { type: Number, required: true }

}, { timestamps: true });

// Fast lookups per user, and a helper for overlap checks per sitter/date
bookingSchema.index({ parent: 1 });
bookingSchema.index({ sitter: 1, date: 1 });

module.exports = mongoose.model('Booking', bookingSchema);

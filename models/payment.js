const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },

  amount: { type: Number, required: true },        // what the parent paid
  commission: { type: Number, required: true },    // platform cut
  payoutAmount: { type: Number, required: true },  // amount - commission

  status: {
    type: String,
    enum: ['held', 'released', 'refunded'],
    default: 'held'
  },

  gatewayReference: { type: String } // id from Stripe/etc.

}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);

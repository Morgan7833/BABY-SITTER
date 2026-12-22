const mongoose = require('mongoose');
const { Schema } = mongoose;

// --- Embedded sub-schemas (owned by the profile, not queried on their own) ---

const childSchema = new Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  allergies: { type: String },
  notes: { type: String }
}, { _id: true });

const availabilitySlotSchema = new Schema({
  day: {
    type: String,
    enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    required: true
  },
  startTime: { type: String, required: true }, // "09:00"
  endTime: { type: String, required: true }    // "17:00"
}, { _id: true });

// --- Base User schema (shared by every role) ---
// discriminatorKey: 'role' — Mongoose adds this field automatically and
// stamps it with the discriminator name ('parent' / 'sitter') whenever a
// document is created through one of the discriminator models below.

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  emailVerified: { type: Boolean, default: false }
}, {
  timestamps: true,
  discriminatorKey: 'role'
});

const User = mongoose.model('User', userSchema);

// --- Parent-only fields ---
// Required here means required ONLY for documents created via ParentProfile.
// A sitter document never sees or validates against these.

const ParentProfile = User.discriminator('parent', new Schema({
  address: { type: String, required: true },
  phone: { type: String, required: true },
  children: [childSchema]
}));

// --- Sitter-only fields ---
// Same idea in reverse: these are required only for documents created
// via SitterProfile, so a parent document is never asked for them.

const SitterProfile = User.discriminator('sitter', new Schema({
  bio: { type: String },
  hourlyRate: { type: Number, required: true },
  serviceArea: { type: String, required: true },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'pending', 'verified'],
    default: 'unverified'
  },
  availability: [availabilitySlotSchema],
  ratingAverage: { type: Number, default: 0 }, // denormalized, updated when reviews come in
  ratingCount: { type: Number, default: 0 }
}));

// Only verified sitters should show up in public search
SitterProfile.schema.index({ role: 1, verificationStatus: 1 });

// Admins have no extra fields, so there's no discriminator for them —
// create them straight off the base model:
//   User.create({ role: 'admin', name, email, passwordHash })

module.exports = { User, ParentProfile, SitterProfile };

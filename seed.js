// One-off script to create the first admin account, since there's no
// public /auth/register route for the admin role on purpose.
// Usage: node seed.js admin@example.com somePassword123

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User } = require('./models');

async function seedAdmin() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Usage: node seed.js <email> <password>');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`A user with ${email} already exists (role: ${existing.role}).`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await User.create({
    role: 'admin',
    name: 'Admin',
    email,
    passwordHash,
    emailVerified: true
  });

  console.log(`Admin created: ${admin.email} (id: ${admin._id})`);
  process.exit(0);
}

seedAdmin().catch(err => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});

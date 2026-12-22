const passport = require('passport');
const crypto = require('node:crypto');
const LocalStrategy = require('passport-local').Strategy;
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const bcrypt = require('bcrypt');
const { User } = require('../models');

// Keep local setup usable when developers have not copied .env.example yet.
// Production must always use a stable secret supplied by the deployment.
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is required in production. Set it in the deployment environment.');
  }
  process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('JWT_SECRET is unset; using a temporary local development key. Tokens expire when the server restarts.');
}

// Used once, at POST /auth/login, to check email + password
passport.use(new LocalStrategy(
  { usernameField: 'email', passwordField: 'password' },
  async (email, password, done) => {
    try {
      const user = await User.findOne({ email: email.toLowerCase().trim() });
      if (!user || user.status !== 'active') return done(null, false, { message: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return done(null, false, { message: 'Invalid credentials' });

      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }
));

// Used on every protected route to verify the Bearer token and load the user
passport.use(new JwtStrategy(
  {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET
  },
  async (payload, done) => {
    try {
      const user = await User.findById(payload.id);
      if (!user || user.status === 'suspended') return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }
));

module.exports = passport;

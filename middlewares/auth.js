const passport = require('../config/passport');

// Verifies the Bearer JWT via the 'jwt' strategy and attaches the full
// Mongoose user document to req.user (req.user.id and req.user.role both
// work as before — .id is Mongoose's string virtual for _id).
const requireAuth = passport.authenticate('jwt', { session: false });

// Usage: requireRole('admin') or requireRole('parent', 'sitter')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized for this action' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };

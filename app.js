const express = require('express');
const cors = require('cors');
const passport = require('./config/passport');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', require('path').join(__dirname, 'views'));
app.use(express.static(require('path').join(__dirname, 'public')));
app.use(passport.initialize()); // no sessions — every protected route is JWT-authenticated per request

app.get('/', (req, res) => res.render('home', { title: 'CareNest | Find trusted childcare' }));
app.get('/login', (req, res) => res.render('login', { title: 'Sign in | CareNest' }));
app.get('/register', (req, res) => res.render('register', { title: 'Join CareNest' }));
app.get('/sitters', (req, res) => res.render('sitters', { title: 'Find a sitter | CareNest' }));
app.get('/dashboard', (req, res) => res.render('dashboard', { title: 'Your dashboard | CareNest' }));

app.use('/auth', require('./routes/authRoutes'));
app.use('/users', require('./routes/userRoutes'));
app.use('/api/sitters', require('./routes/sitterRoutes'));
app.use('/bookings', require('./routes/bookingRoutes'));
app.use('/payments', require('./routes/paymentRoutes'));
// mounted at root — these routers define their own full paths
// (/bookings/:id/reviews, /sitters/:id/reviews, /bookings/:id/messages)
app.use('/', require('./routes/reviewRoutes'));
app.use('/', require('./routes/messageRoutes'));
app.use('/admin', require('./routes/adminRoutes'));

// unmatched route
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// must be registered last — catches every error from routes above
app.use(errorHandler);

module.exports = app;

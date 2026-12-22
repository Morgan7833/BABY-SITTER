require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/baby-sitter';

mongoose.connect(mongoUri)
  .then(() => {
    console.log('Database connected');
    app.listen(port, () => console.log(`CareNest is running at http://localhost:${port}`));
  })
  .catch((error) => {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  });

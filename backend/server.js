// server.js
require('dotenv').config();          // Load environment variables
const app = require('./app');        // Express app
const sequelize = require('./config/sequelize');

// Import models
require('./models/User');
require('./models/Log');
require('./models/Upload');

const PORT = process.env.PORT || 5000;

console.log('Starting server...');

(async () => {
  try {
    console.log('Syncing database tables...');

    await sequelize.sync({ alter: true }); // optional: alter: true updates tables without dropping
    console.log('All tables synced!');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Sequelize sync error:', err);
    process.exit(1); // Exit the process if DB sync fails
  }
})();

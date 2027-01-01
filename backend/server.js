require('dotenv').config({ quiet: true });
const app = require('./app');
const sequelize = require('./config/sequelize');

const PORT = process.env.PORT || 5000;

sequelize
  .sync() // creates the missing tables and leaves the existing ones unchanged
  .then(() => app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Database error:', err.message);
    process.exit(1);
  });

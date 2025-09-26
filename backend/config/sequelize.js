// Sequelize config
const { Sequelize } = require('sequelize');
const db = require('./dbConfig');

const sequelize = new Sequelize(db.database, db.username, db.password, {
  host: db.host,
  dialect: db.dialect,
  logging: db.logging,
});

module.exports = sequelize;

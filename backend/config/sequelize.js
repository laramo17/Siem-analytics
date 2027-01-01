const { Sequelize } = require('sequelize');

const { DB_HOST = 'localhost', DB_PORT = 3306, DB_NAME = 'siem', DB_USER = 'root', DB_PASSWORD = '' } = process.env;

module.exports = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: Number(DB_PORT),
  dialect: 'mysql',
  logging: false,
});

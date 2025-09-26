// Upload model (Sequelize)
const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

const Upload = sequelize.define('Upload', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  filename: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  uploaded_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  fileType: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  fileData: {
    type: DataTypes.BLOB('long'),
    allowNull: false,
  },
}, {
  tableName: 'uploads',
  timestamps: false,
});

module.exports = Upload;

// models/userModel.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
    id: { 
        type: DataTypes.UUID, 
        defaultValue: DataTypes.UUIDV4, 
        primaryKey: true 
    },
    email: { 
        type: DataTypes.STRING, 
        allowNull: false, 
        unique: true 
    },
    passwordHash: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    role: { 
        type: DataTypes.ENUM('user', 'moderator', 'admin'), 
        defaultValue: 'user' 
    },
    // Поля для индивидуальной меры безопасности №6 (Ограничение попыток входа)
    failedAttempts: { 
        type: DataTypes.INTEGER, 
        defaultValue: 0 
    },
    lockUntil: { 
        type: DataTypes.DATE 
    }
});

module.exports = User;
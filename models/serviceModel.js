const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Service = sequelize.define('Service', {
    id: { 
        type: DataTypes.UUID, 
        defaultValue: DataTypes.UUIDV4, 
        primaryKey: true 
    },
    date: { 
        type: DataTypes.DATEONLY, 
        allowNull: false 
    },
    mileage: { 
        type: DataTypes.INTEGER, 
        allowNull: false 
    },
    workDescription: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    cost: { 
        type: DataTypes.FLOAT, 
        allowNull: false 
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false
    }
});

module.exports = Service;
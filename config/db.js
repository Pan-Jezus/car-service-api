// config/db.js
const { Sequelize } = require('sequelize');
require('dotenv').config();

// Инициализация Sequelize с нашей строкой подключения
const sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: false // Обязательная настройка для облачных БД (Neon, AWS)
        }
    },
    logging: false // Отключаем логирование каждого SQL-запроса в консоль, чтобы было чисто
});

module.exports = sequelize;
// server.js
require('dotenv').config();
const app = require('./app');
const sequelize = require('./config/db');
const logger = require('./config/logger');

const User = require('./models/userModel');
const Service = require('./models/serviceModel');

User.hasMany(Service, { foreignKey: 'userId' });
Service.belongsTo(User, { foreignKey: 'userId' });

const PORT = process.env.PORT || 3000;

sequelize.sync({ alter: true }).then(() => {
    logger.info('Таблицы БД PostgreSQL (Neon) успешно синхронизированы');
    app.listen(PORT, () => {
        logger.info(`Сервер Car Service API запущен на порту ${PORT}`, { notifyTelegram: true });
    });
}).catch((err) => {
    logger.error(`Критическая ошибка подключения к БД: ${err.message}`);
    process.exit(1);
});
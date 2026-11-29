// middlewares/authMiddleware.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Доступ запрещен. Токен не предоставлен.' });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // сохраняем данные юзера (id, email, role)
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Неверный или просроченный токен.' });
    }
};
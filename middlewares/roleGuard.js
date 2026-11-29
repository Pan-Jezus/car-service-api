// middlewares/roleGuard.js
module.exports = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            // Логирование подозрительных действий
            console.warn(`[SECURITY WARN] Пользователь ${req.user?.email || 'Unknown'} пытался получить доступ без прав.`);
            return res.status(403).json({ error: 'Доступ запрещен. Недостаточно прав.' });
        }
        next();
    };
};
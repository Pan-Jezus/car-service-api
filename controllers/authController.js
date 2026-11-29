// controllers/authController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

exports.register = async (req, res, next) => {
    try {
        const { email, password, role } = req.body;
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) return res.status(400).json({ error: 'Пользователь уже существует' });

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({ email, passwordHash, role });

        res.status(201).json({ id: user.id, email: user.email, role: user.role });
    } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });

        if (!user) return res.status(400).json({ error: 'Неверный email или пароль' });

        // Мера безопасности №6: Проверка блокировки аккаунта
        if (user.lockUntil && user.lockUntil > new Date()) {
            console.warn(`[SECURITY WARN] Попытка входа в заблокированный аккаунт: ${email}`);
            return res.status(403).json({ error: 'Аккаунт временно заблокирован из-за множества неудачных попыток.' });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);

        if (!isMatch) {
            user.failedAttempts += 1;
            if (user.failedAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // блокировка на 15 минут
                console.warn(`[SECURITY WARN] Аккаунт ${email} ЗАБЛОКИРОВАН.`);
            }
            await user.save();
            return res.status(400).json({ error: 'Неверный email или пароль' });
        }

        // Если пароль верный - сбрасываем счетчик ошибок
        user.failedAttempts = 0;
        user.lockUntil = null;
        await user.save();

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({ token });
    } catch (error) { next(error); }
};

exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.user.id, { attributes: ['id', 'email', 'role'] });
        res.status(200).json(user);
    } catch (error) { next(error); }
};
// validations/schemas.js
const Joi = require('joi');

// Мера безопасности №3: Сложный пароль (минимум 8 символов, 1 цифра, 1 спецсимвол)
const passwordPattern = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/;

const registerSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().pattern(passwordPattern).required().messages({
        'string.pattern.base': 'Пароль должен быть минимум 8 символов, содержать хотя бы одну цифру и спецсимвол (!@#$%^&*)'
    }),
    role: Joi.string().valid('user', 'moderator', 'admin').optional()
});

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

const serviceSchema = Joi.object({
    date: Joi.date().iso().required(),
    mileage: Joi.number().integer().min(0).required(),
    workDescription: Joi.string().min(3).required(),
    cost: Joi.number().min(0).required()
});

// Универсальный middleware для Joi-валидации
const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    next();
};

module.exports = { registerSchema, loginSchema, serviceSchema, validate };
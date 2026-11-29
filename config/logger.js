// config/logger.js
const winston = require('winston');
const Transport = require('winston-transport');
const https = require('https');
const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
}

// Маскирование чувствительных данных (пароли, токены)
const sanitizeFormat = winston.format((info) => {
    if (typeof info.message === 'string') {
        info.message = info.message
            .replace(/"password"\s*:\s*"[^"]*"/gi, '"password":"***"')
            .replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, 'Bearer ***');
    }
    return info;
});

// Кастомный транспорт для отправки логов в Telegram (без сторонних платных сервисов)
class TelegramTransport extends Transport {
    constructor(opts) {
        super(opts);
        this.botToken = opts.botToken;
        this.chatId = opts.chatId;
    }

    log(info, callback) {
        setImmediate(() => this.emit('logged', info));

        if (!this.botToken || !this.chatId || process.env.NODE_ENV === 'test') {
            return callback();
        }

        // Отправляем в Telegram ошибки, предупреждения и стартовые события с флагом notifyTelegram
        if (info.level === 'error' || info.level === 'warn' || info.notifyTelegram) {
            const emoji = info.level === 'error' ? '🚨' : info.level === 'warn' ? '⚠️' : 'ℹ️';
            const text = `${emoji} [${info.level.toUpperCase()}] Car Service API\nВремя: ${info.timestamp}\nСобытие: ${info.message}`;

            const payload = JSON.stringify({
                chat_id: this.chatId,
                text: text.substring(0, 4000)
            });

            const req = https.request({
                hostname: 'api.telegram.org',
                path: `/bot${this.botToken}/sendMessage`,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(payload)
                }
            });

            req.on('error', (err) => console.error('Ошибка отправки лога в Telegram:', err.message));
            req.write(payload);
            req.end();
        }
        callback();
    }
}

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        sanitizeFormat(),
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: path.join(logDir, 'error.log'), level: 'error' }),
        new winston.transports.File({ filename: path.join(logDir, 'combined.log') }),
        new TelegramTransport({
            botToken: process.env.TELEGRAM_BOT_TOKEN,
            chatId: process.env.TELEGRAM_CHAT_ID
        })
    ]
});

if (process.env.NODE_ENV !== 'test') {
    logger.add(new winston.transports.Console({
        format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message }) => `[${timestamp}] ${level}: ${message}`)
        )
    }));
}

module.exports = logger;
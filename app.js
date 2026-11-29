// app.js
require('dotenv').config();
const Sentry = require('@sentry/node');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const os = require('os');
const logger = require('./config/logger');

// Инициализация Sentry до создания маршрутов
if (process.env.SENTRY_DSN) {
    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: process.env.NODE_ENV || 'development',
        tracesSampleRate: 1.0,
        beforeSend(event) {
            // Удаляем заголовки авторизации и куки перед отправкой в Sentry (безопасность)
            if (event.request && event.request.headers) {
                delete event.request.headers.authorization;
                delete event.request.headers.cookie;
            }
            return event;
        }
    });
}

const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');

const app = express();

// Счетчики метрик сервера
const metricsState = {
    totalRequests: 0,
    errorRequests: 0,
    startedAt: new Date().toISOString()
};

// Безопасность и CORS (разрешаем запросы с Vercel и локального фронта)
app.use(helmet({
    contentSecurityPolicy: false // Чтобы встроенный HTML-дашборд /metrics корректно отображался
}));

const allowedOrigins = process.env.FRONTEND_URL
    ? [process.env.FRONTEND_URL, 'http://localhost:5173']
    : '*';

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

// Счетчик запросов и логирование плохих статусов (4xx / 5xx)
app.use((req, res, next) => {
    metricsState.totalRequests += 1;
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        if (res.statusCode >= 500) {
            metricsState.errorRequests += 1;
        } else if (res.statusCode >= 400 && req.path !== '/favicon.ico') {
            logger.warn(`Некорректный запрос: ${req.method} ${req.originalUrl} -> статус ${res.statusCode} (${duration}ms)`);
        }
    });
    next();
});

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 150,
    message: { error: 'Слишком много запросов. Попробуйте позже.' }
});
app.use('/api', limiter);

// === 1. ЭНДПОИНТ ПРОВЕРКИ ДОСТУПНОСТИ (ДЛЯ UPTIMEROBOT) ===
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString()
    });
});

// === 2. ДАШБОРД МЕТРИК (/metrics — HTML страница или JSON) ===
app.get('/metrics', (req, res) => {
    const mem = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const uptimeSec = Math.floor(process.uptime());
    const hours = Math.floor(uptimeSec / 3600);
    const minutes = Math.floor((uptimeSec % 3600) / 60);
    const seconds = uptimeSec % 60;

    const metricsData = {
        status: 'UP',
        startedAt: metricsState.startedAt,
        uptimeFormatted: `${hours}ч ${minutes}м ${seconds}с`,
        uptimeSeconds: uptimeSec,
        requests: {
            total: metricsState.totalRequests,
            errors5xx: metricsState.errorRequests
        },
        memoryMB: {
            rss: +(mem.rss / 1024 / 1024).toFixed(2),
            heapTotal: +(mem.heapTotal / 1024 / 1024).toFixed(2),
            heapUsed: +(mem.heapUsed / 1024 / 1024).toFixed(2)
        },
        cpu: {
            loadAvg1m: +os.loadavg()[0].toFixed(2),
            userMicroSec: cpuUsage.user,
            systemMicroSec: cpuUsage.system
        }
    };

    if (req.query.format === 'json') {
        return res.status(200).json(metricsData);
    }

    // Веб-дашборд метрик
    res.status(200).send(`
        <!DOCTYPE html>
        <html lang="ru">
        <head>
            <meta charset="UTF-8">
            <meta http-equiv="refresh" content="10">
            <title>Дашборд метрик — Car Service API</title>
            <style>
                body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 32px; }
                .container { max-width: 900px; margin: 0 auto; }
                h1 { font-size: 24px; margin-bottom: 8px; }
                .sub { color: #94a3b8; margin-bottom: 24px; font-size: 14px; }
                .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
                .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; }
                .label { color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; }
                .val { font-size: 28px; font-weight: 700; margin-top: 8px; color: #38bdf8; }
                .ok { color: #4ade80; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>📊 Серверный дашборд метрик (Car Service API)</h1>
                <div class="sub">Автообновление каждые 10 сек | Старт сервера: ${metricsData.startedAt} | JSON: <a style="color:#38bdf8" href="/metrics?format=json">/metrics?format=json</a></div>
                <div class="grid">
                    <div class="card"><div class="label">Статус системы</div><div class="val ok">ONLINE (200)</div></div>
                    <div class="card"><div class="label">Время работы (Uptime)</div><div class="val">${metricsData.uptimeFormatted}</div></div>
                    <div class="card"><div class="label">Обработано запросов</div><div class="val">${metricsData.requests.total}</div></div>
                    <div class="card"><div class="label">Ошибки сервера (5xx)</div><div class="val">${metricsData.requests.errors5xx}</div></div>
                    <div class="card"><div class="label">Память RSS</div><div class="val">${metricsData.memoryMB.rss} MB</div></div>
                    <div class="card"><div class="label">Память Heap Used</div><div class="val">${metricsData.memoryMB.heapUsed} / ${metricsData.memoryMB.heapTotal} MB</div></div>
                    <div class="card"><div class="label">Нагрузка CPU (1m avg)</div><div class="val">${metricsData.cpu.loadAvg1m}</div></div>
                </div>
            </div>
        </body>
        </html>
    `);
});

// === 3. ТЕСТОВАЯ ОШИБКА ДЛЯ SENTRY И ЛОГОВ ===
app.get('/debug-sentry', (req, res, next) => {
    next(new Error('Тестовое исключение Sentry: проверка системы сбора ошибок Car Service API!'));
});

// Основные бизнес-маршруты
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);

// Перехватчик ошибок Sentry
if (process.env.SENTRY_DSN) {
    Sentry.setupExpressErrorHandler(app);
}

// Обработка 404
app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не найден' });
});

// Глобальный обработчик ошибок
app.use((err, req, res, next) => {
    logger.error(`${req.method} ${req.originalUrl} - ${err.message}`);
    if (process.env.NODE_ENV === 'production') {
        return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
    res.status(500).json({ error: err.message });
});

module.exports = app;
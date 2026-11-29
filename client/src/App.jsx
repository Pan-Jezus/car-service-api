import React, { useState, useEffect } from 'react';
import * as Sentry from '@sentry/react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function App() {
  const [health, setHealth] = useState('Проверка...');
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [services, setServices] = useState([]);
  const [message, setMessage] = useState('');

  // Форма новой записи ТО
  const [date, setDate] = useState('2026-11-29');
  const [mileage, setMileage] = useState('');
  const [workDescription, setWorkDescription] = useState('');
  const [cost, setCost] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((r) => r.json())
      .then((d) => setHealth(`ONLINE (Uptime: ${d.uptimeSeconds} сек)`))
      .catch(() => setHealth('OFFLINE'));
  }, []);

  useEffect(() => {
    if (token) loadServices();
  }, [token]);

  const loadServices = async () => {
    try {
      const res = await fetch(`${API_URL}/api/services`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setServices(data);
    } catch (err) {
      Sentry.captureException(err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage('');
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка запроса');

      if (isRegister) {
        setMessage('Регистрация успешна! Теперь войдите.');
        setIsRegister(false);
      } else {
        localStorage.setItem('token', data.token);
        setToken(data.token);
      }
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          date,
          mileage: Number(mileage),
          workDescription,
          cost: Number(cost)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');
      setMileage('');
      setWorkDescription('');
      setCost('');
      loadServices();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const triggerFrontendError = () => {
    const err = new Error('Тестовая ошибка React Frontend для Sentry!');
    Sentry.captureException(err);
    alert('Тестовая ошибка отправлена в Sentry!');
  };

  return (
    <div style={{ maxWidth: 820, margin: '32px auto', padding: '0 16px' }}>
      <header style={{ background: '#0f172a', color: '#fff', padding: 20, borderRadius: 12, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>🚗 Цифровая сервисная книжка</h1>
          <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>Статус API: <strong style={{ color: '#4ade80' }}>{health}</strong> | <a href={`${API_URL}/metrics`} target="_blank" rel="noreferrer" style={{ color: '#38bdf8' }}>Метрики сервера</a></div>
        </div>
        <button onClick={triggerFrontendError} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 6, cursor: 'pointer' }}>
          Тест Sentry UI
        </button>
      </header>

      {message && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 16 }}>
          {message}
        </div>
      )}

      {!token ? (
        <form onSubmit={handleAuth} style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ marginTop: 0 }}>{isRegister ? 'Регистрация' : 'Вход в систему'}</h2>
          <div style={{ marginBottom: 12 }}>
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: '100%', padding: 10, boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <input type="password" placeholder="Пароль (мин. 8 симв., цифра и спецсимвол)" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '100%', padding: 10, boxSizing: 'border-box' }} />
          </div>
          <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 6, cursor: 'pointer' }}>
            {isRegister ? 'Зарегистрироваться' : 'Войти'}
          </button>
          <button type="button" onClick={() => setIsRegister(!isRegister)} style={{ marginLeft: 12, background: 'transparent', border: 'none', color: '#2563eb', cursor: 'pointer' }}>
            {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Регистрация'}
          </button>
        </form>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ margin: 0 }}>История обслуживания</h2>
            <button onClick={() => { localStorage.removeItem('token'); setToken(''); }} style={{ padding: '6px 14px', cursor: 'pointer' }}>Выйти</button>
          </div>

          <form onSubmit={handleCreateService} style={{ background: '#fff', padding: 20, borderRadius: 12, marginBottom: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required style={{ padding: 8 }} />
            <input type="number" placeholder="Пробег (км)" value={mileage} onChange={(e) => setMileage(e.target.value)} required style={{ padding: 8 }} />
            <input type="text" placeholder="Описание работ (напр. Замена масла)" value={workDescription} onChange={(e) => setWorkDescription(e.target.value)} required style={{ padding: 8 }} />
            <input type="number" placeholder="Стоимость (BYN)" value={cost} onChange={(e) => setCost(e.target.value)} required style={{ padding: 8 }} />
            <button type="submit" style={{ gridColumn: 'span 2', background: '#16a34a', color: '#fff', border: 'none', padding: 10, borderRadius: 6, cursor: 'pointer' }}>
              + Добавить запись ТО
            </button>
          </form>

          {services.map((s) => (
            <div key={s.id} style={{ background: '#fff', padding: 16, borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between', borderLeft: '4px solid #2563eb' }}>
              <div>
                <strong>{s.workDescription}</strong>
                <div style={{ fontSize: 13, color: '#64748b' }}>Дата: {s.date} | Пробег: {s.mileage} км</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{s.cost} BYN</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
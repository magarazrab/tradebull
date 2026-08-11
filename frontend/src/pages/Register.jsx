import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { IconBull } from '../components/Icons';

export default function Register() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { register, loading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(email, username, password);
      navigate('/');
    } catch {}
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-[400px]">
        <div className="text-center mb-8">
          <div className="inline-flex mb-4"><IconBull size={56} /></div>
          <h1 className="text-[28px] font-semibold tracking-tight text-white">TradeBULL</h1>
          <p className="text-[14px] text-[#636366] mt-1">Создайте учебный аккаунт</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h2 className="text-[17px] font-semibold text-white">Регистрация</h2>
          {error && <div className="bg-loss text-loss text-[13px] px-3 py-2 rounded-xl">{error}</div>}
          <div>
            <label className="text-[12px] text-[#636366] block mb-1.5">Email</label>
            <input type="email" className="input-dark" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="text-[12px] text-[#636366] block mb-1.5">Username</label>
            <input type="text" className="input-dark" value={username} onChange={(e) => setUsername(e.target.value)} pattern="[a-zA-Z0-9_]{3,30}" required />
          </div>
          <div>
            <label className="text-[12px] text-[#636366] block mb-1.5">Пароль</label>
            <input type="password" className="input-dark" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-[15px]">
            {loading ? 'Создание...' : 'Создать аккаунт'}
          </button>
          <p className="text-[13px] text-[#636366] text-center">
            Уже есть аккаунт? <Link to="/login" className="text-[#30d158]">Войти</Link>
          </p>
        </form>
        <p className="mt-4 text-center text-[11px] text-[#636366]">
          После регистрации — виртуальный баланс $10,000
        </p>
      </div>
    </div>
  );
}

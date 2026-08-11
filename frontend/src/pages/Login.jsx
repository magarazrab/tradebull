import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { IconBull } from '../components/Icons';

export default function Login() {
  const [email, setEmail] = useState('demo@tradebull.app');
  const [password, setPassword] = useState('demo1234');
  const { login, loading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await login(email, password);
      if (data?.user?.role === 'ADMIN' || data?.user?.role === 'MODERATOR') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch {}
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-[400px]">
        <div className="text-center mb-8">
          <div className="inline-flex mb-4">
            <IconBull size={56} />
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight text-white">TradeBULL</h1>
          <p className="text-[14px] text-[#636366] mt-1">Educational Trading Terminal</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <h2 className="text-[17px] font-semibold text-white">Вход</h2>
          {error && (
            <div className="bg-loss text-loss text-[13px] px-3 py-2 rounded-xl">{error}</div>
          )}
          <div>
            <label className="text-[12px] text-[#636366] block mb-1.5">Email</label>
            <input type="email" className="input-dark" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="text-[12px] text-[#636366] block mb-1.5">Пароль</label>
            <input type="password" className="input-dark" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-[15px]">
            {loading ? 'Вход...' : 'Войти'}
          </button>
          <p className="text-[13px] text-[#636366] text-center">
            Нет аккаунта?{' '}
            <Link to="/register" className="text-[#30d158]">Регистрация</Link>
          </p>
        </form>

        <div className="mt-6 text-center text-[11px] text-[#636366] space-y-1">
          <p>Demo: demo@tradebull.app / demo1234</p>
          <p>Admin: admin@tradebull.app / admin1234</p>
          <p className="text-[#48484a] mt-2">Только виртуальные сделки · Обучение без риска</p>
        </div>
      </div>
    </div>
  );
}

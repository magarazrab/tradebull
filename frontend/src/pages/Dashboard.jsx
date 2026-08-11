import { useEffect, useState, memo } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { tradingApi, instrumentsApi, educationApi } from '../api/client';
import { IconChart, IconBook, IconBriefcase, IconDumbbell, IconTrendUp, IconTrendDown } from '../components/Icons';

const levelNames = ['', 'Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Professional'];

function Dashboard() {
  const { user, refreshMe } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [instruments, setInstruments] = useState([]);
  const [recentTrades, setRecentTrades] = useState([]);
  const [progress, setProgress] = useState(null);

  useEffect(() => {
    refreshMe();
    tradingApi.stats().then((r) => setStats(r.data)).catch(() => {});
    instrumentsApi.list().then((r) => setInstruments(r.data.slice(0, 8))).catch(() => {});
    tradingApi.history(5).then((r) => setRecentTrades(r.data)).catch(() => {});
    educationApi.progress().then((r) => setProgress(r.data)).catch(() => {});
  }, []);

  const profile = user?.profile;
  const balance = profile?.virtualBalance || 0;
  const pnl = stats?.totalPnL || 0;
  const pnlPercent = profile?.initialBalance
    ? ((balance - profile.initialBalance) / profile.initialBalance) * 100
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-white">
            Привет, {user?.username}
          </h1>
          <p className="text-[13px] text-[#636366] mt-0.5">
            Учебный терминал · Виртуальный счёт · Без реальных денег
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/education" className="btn-primary flex items-center gap-2 text-[13px] py-2">
            <IconBook size={15} /> Обучение
          </Link>
          <Link to="/practice" className="btn-ghost flex items-center gap-2 text-[13px] py-2">
            <IconDumbbell size={15} /> Практика
          </Link>
          <Link to="/terminal" className="btn-ghost flex items-center gap-2 text-[13px] py-2">
            <IconChart size={15} /> Терминал
          </Link>
          <Link to="/portfolio" className="btn-ghost flex items-center gap-2 text-[13px] py-2">
            <IconBriefcase size={15} /> Портфель
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card">
          <div className="text-[11px] text-[#636366] uppercase tracking-wide">Баланс</div>
          <div className="text-[22px] font-semibold font-price mt-1 text-[#30d158]">
            ${balance.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card">
          <div className="text-[11px] text-[#636366] uppercase tracking-wide">P/L</div>
          <div className={`text-[22px] font-semibold font-price mt-1 flex items-center gap-1 ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
            {pnl >= 0 ? <IconTrendUp size={18} /> : <IconTrendDown size={18} />}
            {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}
          </div>
        </div>
        <div className="card">
          <div className="text-[11px] text-[#636366] uppercase tracking-wide">Изменение</div>
          <div className={`text-[22px] font-semibold font-price mt-1 ${pnlPercent >= 0 ? 'text-profit' : 'text-loss'}`}>
            {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
          </div>
        </div>
        <div className="card">
          <div className="text-[11px] text-[#636366] uppercase tracking-wide">Уровень</div>
          <div className="text-[20px] font-semibold mt-1 text-white">{levelNames[profile?.level || 1]}</div>
          <div className="text-[11px] text-[#636366]">{profile?.xp || 0} XP</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <h2 className="font-semibold text-[14px] text-white mb-3">Прогресс обучения</h2>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <span className="text-[#a1a1a6]">Уровень {profile?.level || 1}/5</span>
                <span className="text-[#636366] font-price">{profile?.xp || 0} XP</span>
              </div>
              <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#30d158] rounded-full transition-all"
                  style={{ width: `${Math.min(100, ((profile?.xp || 0) % 500) / 5)}%` }}
                />
              </div>
            </div>
            <div className="text-[13px] text-[#636366]">
              Уроков завершено: {progress?.progress?.filter((p) => p.completed).length || 0}
            </div>
            <div className="text-[13px] text-[#636366]">
              Skill Score:{' '}
              <span className="text-[#30d158] font-price">{profile?.tradingSkillScore?.toFixed(0) || 0}</span>
            </div>
            <Link to="/education" className="btn-primary inline-block text-[13px] mt-1">
              Продолжить обучение
            </Link>
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold text-[14px] text-white mb-3">Рынки</h2>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {instruments.map((inst) => (
              <Link
                key={inst.id}
                to={`/terminal?symbol=${inst.symbol}`}
                className="flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-white/[0.04] transition-colors"
              >
                <div>
                  <div className="font-price text-[13px] text-white">{inst.symbol}</div>
                  <div className="text-[10px] text-[#636366]">{inst.type}</div>
                </div>
                <div className="font-price text-[13px] text-[#a1a1a6]">
                  {inst.basePrice.toFixed(inst.type === 'FOREX' ? 4 : 2)}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-[14px] text-white mb-3">Последние сделки</h2>
        {recentTrades.length === 0 ? (
          <p className="text-[#636366] text-[13px]">Пока нет сделок. Откройте первую в Терминале.</p>
        ) : (
          <div className="space-y-1">
            {recentTrades.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/[0.03]">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${t.side === 'BUY' ? 'bg-profit text-profit' : 'bg-loss text-loss'}`}>
                    {t.side}
                  </span>
                  <span className="font-price text-[13px] text-white">{t.instrument?.symbol}</span>
                </div>
                <div className={`font-price text-[13px] ${(t.pnl || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {t.status === 'CLOSED' ? `${t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}` : 'OPEN'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(Dashboard);

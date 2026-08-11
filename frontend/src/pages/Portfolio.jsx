import { useEffect, useState, memo } from 'react';
import { tradingApi, profileApi } from '../api/client';
import { useAuthStore } from '../store/authStore';

function Portfolio() {
  const { user, refreshMe } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    tradingApi.stats().then((r) => setStats(r.data)).catch(() => {});
    tradingApi.history(30).then((r) => setHistory(r.data)).catch(() => {});
  }, []);

  const reset = async () => {
    if (!confirm('Сбросить виртуальный баланс до $10,000?')) return;
    await profileApi.resetBalance();
    await refreshMe();
    tradingApi.stats().then((r) => setStats(r.data));
    tradingApi.history(30).then((r) => setHistory(r.data));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-white tracking-tight">Портфель</h1>
          <p className="text-[13px] text-[#636366]">Статистика симулятора · Виртуальный счёт</p>
        </div>
        <button onClick={reset} className="btn-ghost text-[13px]">Сбросить баланс</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Баланс', value: `$${(stats?.balance || 0).toLocaleString()}`, cls: 'text-[#30d158]' },
          { label: 'Total P/L', value: `${(stats?.totalPnL || 0) >= 0 ? '+' : ''}${(stats?.totalPnL || 0).toFixed(2)}`, cls: (stats?.totalPnL || 0) >= 0 ? 'text-profit' : 'text-loss' },
          { label: 'Win Rate', value: `${stats?.winRate || 0}%`, cls: 'text-white' },
          { label: 'Profit Factor', value: stats?.profitFactor || 0, cls: 'text-white' },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="text-[11px] text-[#636366] uppercase">{s.label}</div>
            <div className={`text-[20px] font-semibold font-price mt-1 ${s.cls}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <div className="card">
          <div className="text-[11px] text-[#636366]">Average Win</div>
          <div className="text-[17px] font-price text-profit mt-1">${(stats?.averageWin || 0).toFixed(2)}</div>
        </div>
        <div className="card">
          <div className="text-[11px] text-[#636366]">Average Loss</div>
          <div className="text-[17px] font-price text-loss mt-1">${(stats?.averageLoss || 0).toFixed(2)}</div>
        </div>
        <div className="card">
          <div className="text-[11px] text-[#636366]">Risk / Reward</div>
          <div className="text-[17px] font-price text-white mt-1">{stats?.riskReward || 0}</div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-[14px] text-white mb-3">Trading Skill Score</h3>
        <div className="text-[36px] font-semibold text-[#30d158] font-price">
          {(user?.profile?.tradingSkillScore || 0).toFixed(0)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
          {[
            ['Знания', user?.profile?.knowledgeScore],
            ['Дисциплина', user?.profile?.disciplineScore],
            ['Риск-менеджмент', user?.profile?.riskScore],
            ['Анализ', user?.profile?.analysisScore],
            ['Стабильность', user?.profile?.stabilityScore],
            ['Симулятор', user?.profile?.simulatorScore],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between px-2 py-1.5 rounded-lg bg-white/[0.03]">
              <span className="text-[#636366]">{label}</span>
              <span className="font-price text-white">{(val || 0).toFixed(0)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-[14px] text-white mb-3">История сделок</h3>
        {history.length === 0 ? (
          <p className="text-[#636366] text-[13px]">Нет сделок</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-[#636366] text-[11px] border-b border-white/[0.06]">
                  <th className="text-left py-2 font-medium">Символ</th>
                  <th className="text-left py-2 font-medium">Сторона</th>
                  <th className="text-right py-2 font-medium">Вход</th>
                  <th className="text-right py-2 font-medium">Выход</th>
                  <th className="text-right py-2 font-medium">P/L</th>
                  <th className="text-left py-2 font-medium">Статус</th>
                </tr>
              </thead>
              <tbody>
                {history.map((t) => (
                  <tr key={t.id} className="border-b border-white/[0.04]">
                    <td className="py-2 font-price text-white">{t.instrument?.symbol}</td>
                    <td className={t.side === 'BUY' ? 'text-profit' : 'text-loss'}>{t.side}</td>
                    <td className="text-right font-price">{t.entryPrice}</td>
                    <td className="text-right font-price">{t.exitPrice || '—'}</td>
                    <td className={`text-right font-price ${(t.pnl || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {t.pnl != null ? `${t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}` : '—'}
                    </td>
                    <td className="text-[#636366]">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(Portfolio);

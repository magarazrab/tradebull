import { useEffect, useState, memo } from 'react';
import { useAuthStore } from '../store/authStore';
import { educationApi } from '../api/client';
import { IconShield } from '../components/Icons';
import { useUiStore } from '../store/uiStore';

const levelNames = ['', 'Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Professional'];

function Profile() {
  const { user, refreshMe } = useAuthStore();
  const { device, sizes, setDevice } = useUiStore();
  const [achievements, setAchievements] = useState({ all: [], unlocked: [] });
  const [certificates, setCertificates] = useState([]);
  const [social, setSocial] = useState({});

  useEffect(() => {
    educationApi.achievements().then((r) => setAchievements(r.data)).catch(() => {});
    educationApi.progress().then((r) => setCertificates(r.data.certificates || [])).catch(() => {});
    refreshMe();
    import('../api/client').then(({ default: client }) => {
      client.get('/profile/public-settings').then((r) => setSocial(r.data.social || {})).catch(() => {});
    });
  }, []);

  const profile = user?.profile;
  const unlockedIds = new Set(achievements.unlocked?.map((u) => u.achievementId) || []);
  const showMt5 = (profile?.level || 1) >= 4 && (profile?.tradingSkillScore || 0) >= 70;

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="card flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-[#111] border border-white/[0.08] flex items-center justify-center text-[20px] font-semibold text-[#30d158]">
          {user?.username?.[0]?.toUpperCase() || '?'}
        </div>
        <div>
          <h1 className="text-[18px] font-semibold text-white">{user?.username}</h1>
          <p className="text-[13px] text-[#636366]">{user?.email}</p>
          <div className="flex gap-2 mt-1 text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[#a1a1a6]">{user?.role}</span>
            <span className="px-2 py-0.5 rounded-md bg-[#30d158]/15 text-[#30d158]">
              {levelNames[profile?.level || 1]} · {profile?.xp || 0} XP
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          [profile?.tradingSkillScore?.toFixed(0) || 0, 'Skill Score', 'text-[#30d158]'],
          [profile?.totalTrades || 0, 'Сделок', 'text-white'],
          [profile?.winningTrades || 0, 'Прибыльных', 'text-profit'],
          [`$${(profile?.virtualBalance || 0).toLocaleString()}`, 'Баланс', 'text-white'],
        ].map(([val, label, cls]) => (
          <div key={label} className="card text-center">
            <div className={`text-[22px] font-semibold font-price ${cls}`}>{val}</div>
            <div className="text-[11px] text-[#636366]">{label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="font-semibold text-[14px] text-white mb-3">Размер интерфейса</h2>
        <p className="text-[12px] text-[#636366] mb-3">Как на телефоне, планшете или ПК — рамка меняется сразу.</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(sizes).map(([key, s]) => (
            <button
              key={key}
              onClick={() => setDevice(key)}
              className={`px-3 py-2 rounded-xl text-[13px] font-medium ${
                device === key ? 'bg-[#26a69a] text-black' : 'bg-white/[0.06] text-[#a1a1a6]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-[14px] text-white mb-3">Достижения</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {(achievements.all || []).map((a) => {
            const unlocked = unlockedIds.has(a.id);
            return (
              <div
                key={a.id}
                className={`px-3 py-2.5 rounded-xl border text-[13px] ${
                  unlocked
                    ? 'border-[#30d158]/25 bg-[#30d158]/10'
                    : 'border-white/[0.06] bg-white/[0.02] opacity-50'
                }`}
              >
                <div className="font-medium text-white">{a.title}</div>
                <div className="text-[11px] text-[#636366]">{a.description}</div>
                <div className="text-[10px] text-[#636366] mt-0.5">+{a.xpReward} XP</div>
              </div>
            );
          })}
        </div>
      </div>

      {certificates.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-[14px] text-white mb-3">Сертификаты</h2>
          <div className="space-y-2">
            {certificates.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <IconShield size={16} className="text-[#ff9f0a]" />
                <div>
                  <div className="font-medium text-[13px] text-white">{c.title}</div>
                  <div className="text-[11px] text-[#636366]">
                    {new Date(c.issuedAt).toLocaleDateString('ru')} · ID: {c.certificateId.slice(0, 8)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(social.telegram || social.youtube || social.instagram || social.twitter || social.discord || social.website) && (
        <div className="card">
          <h2 className="font-semibold text-[14px] text-white mb-3">Наши соцсети</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(social).filter(([, v]) => v).map(([k, v]) => (
              <a key={k} href={v} target="_blank" rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] text-[12px] text-[#a1a1a6] hover:text-white capitalize">
                {k}
              </a>
            ))}
          </div>
        </div>
      )}

      {showMt5 && (
        <div className="card border border-[#30d158]/20">
          <h2 className="font-semibold text-[16px] text-white mb-2">Готовы к следующему шагу?</h2>
          <p className="text-[13px] text-[#a1a1a6] mb-4">
            Вы достигли высокого уровня. Можно перейти к MetaTrader 5 (вне платформы, на свой риск).
          </p>
          <a
            href="https://www.metatrader5.com/ru/download"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-block text-center"
          >
            Перейти к MetaTrader 5
          </a>
          <p className="text-[10px] text-[#636366] mt-2">
            TradeBULL не связан с MetaQuotes.
          </p>
        </div>
      )}
    </div>
  );
}

export default memo(Profile);

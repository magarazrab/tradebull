import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import {
  IconBull, IconShield, IconLogout, IconHome, IconUser, IconBook, IconChart,
} from '../components/Icons';

const TABS = [
  { id: 'dashboard', label: 'Обзор', icon: IconHome },
  { id: 'users', label: 'Пользователи', icon: IconUser },
  { id: 'courses', label: 'Курсы', icon: IconBook },
  { id: 'trades', label: 'Сделки', icon: IconChart },
  { id: 'settings', label: 'Настройки', icon: IconShield },
];

export default function Admin() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [dash, setDash] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [courses, setCourses] = useState([]);
  const [logs, setLogs] = useState([]);
  const [settingsForm, setSettingsForm] = useState({
    social: { telegram: '', youtube: '', instagram: '', twitter: '', discord: '', website: '' },
    supportEmail: '',
    defaultBalance: 10000,
    maintenanceMode: false,
  });
  const [settingsMsg, setSettingsMsg] = useState('');

  useEffect(() => {
    adminApi.dashboard().then((r) => setDash(r.data)).catch(() => {});
    loadUsers();
    adminApi.courses().then((r) => setCourses(r.data || [])).catch(() => {});
    adminApi.logs().then((r) => setLogs(r.data || [])).catch(() => {});
    adminApi.getSettings().then((r) => {
      setSettingsForm({
        social: { telegram: '', youtube: '', instagram: '', twitter: '', discord: '', website: '', ...(r.data.social || {}) },
        supportEmail: r.data.supportEmail || '',
        defaultBalance: r.data.defaultBalance || 10000,
        maintenanceMode: !!r.data.maintenanceMode,
      });
    }).catch(() => {});
  }, []);

  const loadUsers = (q = '') => {
    adminApi.users({ search: q, limit: 100 }).then((r) => setUsers(r.data.users || [])).catch(() => {});
  };

  const toggleBlock = async (u) => {
    await adminApi.updateUser(u.id, { isBlocked: !u.isBlocked });
    loadUsers(search);
  };

  const changeRole = async (u, role) => {
    await adminApi.updateUser(u.id, { role });
    loadUsers(search);
  };

  const setBalance = async (u) => {
    const val = prompt('Новый виртуальный баланс:', u.profile?.virtualBalance || 10000);
    if (val == null) return;
    await adminApi.updateUser(u.id, { virtualBalance: Number(val) });
    loadUsers(search);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-black flex text-[14px]">
      {/* Admin sidebar */}
      <aside className="hidden md:flex flex-col w-[220px] border-r border-white/[0.06] fixed h-full bg-[#0a0a0a]">
        <div className="p-5 flex items-center gap-3 border-b border-white/[0.06]">
          <IconBull size={32} />
          <div>
            <div className="font-semibold text-white">TradeBULL</div>
            <div className="text-[10px] text-[#ff9f0a] uppercase tracking-wider">Admin Panel</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                tab === t.id
                  ? 'bg-[#ff9f0a]/15 text-[#ff9f0a]'
                  : 'text-[#a1a1a6] hover:bg-white/[0.04]'
              }`}
            >
              <t.icon size={17} />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/[0.06]">
          <div className="text-[12px] text-[#636366] mb-1">{user?.username}</div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-[13px] text-[#a1a1a6] hover:text-[#ff453a]">
            <IconLogout size={15} /> Выйти
          </button>
        </div>
      </aside>

      {/* Mobile tabs */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-[#0a0a0a] border-b border-white/[0.06] px-3 py-2 flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-[12px] whitespace-nowrap ${
              tab === t.id ? 'bg-[#ff9f0a]/20 text-[#ff9f0a]' : 'text-[#a1a1a6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className="flex-1 md:ml-[220px] pt-14 md:pt-0 p-4 md:p-6 max-w-[1400px]">
        <div className="mb-6">
          <h1 className="text-[22px] font-semibold text-white tracking-tight">
            {TABS.find((t) => t.id === tab)?.label}
          </h1>
          <p className="text-[13px] text-[#636366] mt-0.5">
            Управление платформой · Админ не торгует в симуляторе
          </p>
        </div>

        {tab === 'dashboard' && dash && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                ['Пользователи', dash.stats?.usersCount],
                ['Активные', dash.stats?.activeUsers],
                ['Сделки', dash.stats?.tradesCount],
                ['Открытые', dash.stats?.openPositions],
                ['Курсы', dash.stats?.coursesCount],
                ['Уроки', dash.stats?.lessonsCount],
              ].map(([label, val]) => (
                <div key={label} className="card">
                  <div className="text-[11px] text-[#636366] uppercase tracking-wide">{label}</div>
                  <div className="text-[22px] font-semibold font-price mt-1 text-white">{val ?? 0}</div>
                </div>
              ))}
            </div>
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="card">
                <h3 className="font-semibold text-[13px] mb-3 text-white">Последние пользователи</h3>
                <div className="space-y-1.5">
                  {(dash.recentUsers || []).map((u) => (
                    <div key={u.id} className="flex justify-between px-2 py-2 rounded-lg bg-white/[0.03]">
                      <span className="font-medium text-white">{u.username}</span>
                      <span className="text-[11px] text-[#636366]">{u.role}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card">
                <h3 className="font-semibold text-[13px] mb-3 text-white">Последние сделки (симулятор)</h3>
                <div className="space-y-1.5">
                  {(dash.recentTrades || []).map((t) => (
                    <div key={t.id} className="flex justify-between px-2 py-2 rounded-lg bg-white/[0.03] text-[13px]">
                      <span>
                        <span className="font-price text-white">{t.instrument?.symbol}</span>
                        <span className="text-[#636366] ml-2">{t.user?.username}</span>
                      </span>
                      <span className={t.side === 'BUY' ? 'text-profit' : 'text-loss'}>{t.side}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <div className="flex gap-2 mb-4">
              <input
                className="input-dark text-[13px] flex-1"
                placeholder="Поиск email / username"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadUsers(search)}
              />
              <button onClick={() => loadUsers(search)} className="btn-ghost text-[13px]">
                Найти
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-[#636366] text-[11px] border-b border-white/[0.06]">
                    <th className="text-left py-2 font-medium">User</th>
                    <th className="text-left py-2 font-medium">Role</th>
                    <th className="text-right py-2 font-medium">Balance</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    <th className="text-right py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-white/[0.04]">
                      <td className="py-2.5">
                        <div className="font-medium text-white">{u.username}</div>
                        <div className="text-[11px] text-[#636366]">{u.email}</div>
                      </td>
                      <td>
                        <select
                          className="bg-[#111] border border-white/[0.08] rounded-lg px-2 py-1 text-[12px]"
                          value={u.role}
                          onChange={(e) => changeRole(u, e.target.value)}
                        >
                          {['USER', 'INSTRUCTOR', 'MODERATOR', 'ADMIN'].map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right font-price text-[12px]">
                        ${(u.profile?.virtualBalance || 0).toLocaleString()}
                      </td>
                      <td>
                        <span className={u.isBlocked ? 'text-loss' : 'text-profit'}>
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td className="text-right space-x-2">
                        <button onClick={() => setBalance(u)} className="text-[12px] text-[#0a84ff] hover:underline">
                          Balance
                        </button>
                        <button onClick={() => toggleBlock(u)} className="text-[12px] text-[#ff9f0a] hover:underline">
                          {u.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'courses' && (
          <div className="space-y-3">
            {(courses || []).map((c) => (
              <div key={c.id} className="card flex justify-between items-start gap-4">
                <div>
                  <div className="font-semibold text-white">{c.title}</div>
                  <div className="text-[12px] text-[#636366] mt-0.5">
                    Level {c.level} · {c.lessons?.length || 0} уроков · {c.xpReward} XP
                  </div>
                  <div className="text-[13px] text-[#a1a1a6] mt-1 line-clamp-2">{c.description}</div>
                </div>
                <span className={`text-[11px] px-2 py-1 rounded-lg ${c.isPublished ? 'bg-profit text-profit' : 'bg-white/[0.06] text-[#636366]'}`}>
                  {c.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
            ))}
            <p className="text-[12px] text-[#636366]">
              Создание/редактирование уроков: API POST /api/admin/courses · POST /api/admin/lessons
            </p>
          </div>
        )}

        {tab === 'trades' && (
          <div className="card">
            <h3 className="font-semibold text-[13px] mb-3">Активность симулятора</h3>
            <div className="space-y-1.5">
              {(dash?.recentTrades || []).map((t) => (
                <div key={t.id} className="flex justify-between px-2 py-2 rounded-lg bg-white/[0.03] text-[13px]">
                  <span>
                    <span className="font-price text-white">{t.instrument?.symbol}</span>
                    <span className="text-[#636366] ml-2">{t.user?.username}</span>
                    <span className="text-[#636366] ml-2 text-[11px]">
                      {new Date(t.openedAt).toLocaleString('ru')}
                    </span>
                  </span>
                  <span className={t.side === 'BUY' ? 'text-profit' : 'text-loss'}>{t.side}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-4">
            <div className="card space-y-4">
              <h3 className="font-semibold text-white">Социальные сети</h3>
              <p className="text-[12px] text-[#636366]">Ссылки показываются пользователям в профиле и подвале. Можно менять в любой момент.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {['telegram', 'youtube', 'instagram', 'twitter', 'discord', 'website'].map((key) => (
                  <div key={key}>
                    <label className="text-[11px] text-[#636366] uppercase block mb-1">{key}</label>
                    <input
                      className="input-dark text-[13px]"
                      placeholder={`https://...`}
                      value={settingsForm.social?.[key] || ''}
                      onChange={(e) =>
                        setSettingsForm((f) => ({
                          ...f,
                          social: { ...f.social, [key]: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="text-[11px] text-[#636366] block mb-1">Email поддержки</label>
                <input
                  className="input-dark text-[13px]"
                  value={settingsForm.supportEmail}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, supportEmail: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-[11px] text-[#636366] block mb-1">Стартовый баланс новых пользователей ($)</label>
                <input
                  type="number"
                  className="input-dark text-[13px]"
                  value={settingsForm.defaultBalance}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, defaultBalance: Number(e.target.value) }))}
                />
              </div>
              <label className="flex items-center gap-2 text-[13px] text-[#a1a1a6]">
                <input
                  type="checkbox"
                  checked={settingsForm.maintenanceMode}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, maintenanceMode: e.target.checked }))}
                />
                Режим обслуживания
              </label>
              <button
                className="btn-primary text-[13px]"
                onClick={async () => {
                  try {
                    await adminApi.saveSettings(settingsForm);
                    setSettingsMsg('Сохранено');
                    setTimeout(() => setSettingsMsg(''), 2000);
                  } catch {
                    setSettingsMsg('Ошибка сохранения');
                  }
                }}
              >
                Сохранить настройки
              </button>
              {settingsMsg && <p className="text-[13px] text-[#30d158]">{settingsMsg}</p>}
            </div>
            <div className="card">
              <h3 className="font-semibold text-white mb-2">Платформа</h3>
              <ul className="text-[13px] text-[#a1a1a6] space-y-1.5">
                <li>Только виртуальная торговля — реальных денег нет</li>
                <li>Админ не торгует в пользовательском терминале</li>
                <li>Binary-симулятор: ставка списывается сразу, выплата при верном прогнозе</li>
                <li>Роли: USER · INSTRUCTOR · MODERATOR · ADMIN</li>
              </ul>
            </div>
            <div className="card">
              <h3 className="font-semibold text-white mb-2">Системные логи</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {(logs || []).slice(0, 30).map((l) => (
                  <div key={l.id} className="text-[12px] text-[#636366] px-2 py-1 rounded bg-white/[0.02]">
                    <span className="text-[#a1a1a6]">{l.action}</span>
                    {l.target && <span className="ml-2">{String(l.target).slice(0, 12)}</span>}
                    <span className="ml-2 text-[10px]">{new Date(l.createdAt).toLocaleString('ru')}</span>
                  </div>
                ))}
                {!logs?.length && <p className="text-[#636366] text-[13px]">Логи появятся после действий админа</p>}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

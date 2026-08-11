import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useState, memo } from 'react';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import clsx from 'clsx';
import {
  IconBull, IconHome, IconChart, IconBook, IconBriefcase,
  IconUser, IconBot, IconDumbbell, IconLogout, IconMenu, IconClose,
} from './Icons';

const navItems = [
  { to: '/', icon: IconHome, label: 'Главная' },
  { to: '/terminal', icon: IconChart, label: 'Терминал' },
  { to: '/practice', icon: IconDumbbell, label: 'Практика' },
  { to: '/education', icon: IconBook, label: 'Обучение' },
  { to: '/portfolio', icon: IconBriefcase, label: 'Портфель' },
  { to: '/ai-coach', icon: IconBot, label: 'AI Coach' },
  { to: '/journal', icon: IconBook, label: 'Дневник' },
  { to: '/challenges', icon: IconDumbbell, label: 'Челленджи' },
  { to: '/calendar', icon: IconBriefcase, label: 'Календарь' },
  { to: '/profile', icon: IconUser, label: 'Профиль' },
];

function Layout() {
  const { user, logout } = useAuthStore();
  const { device, sizes, setDevice, maxWidth } = useUiStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isTerminal = location.pathname.startsWith('/terminal');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const balance = (user?.profile?.virtualBalance ?? 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  const shellStyle = {
    maxWidth: maxWidth(),
    margin: '0 auto',
    width: '100%',
    minHeight: '100vh',
    boxShadow: device !== 'full' ? '0 0 0 1px rgba(255,255,255,0.06), 0 25px 80px rgba(0,0,0,0.8)' : 'none',
  };

  // Terminal is fullscreen within shell — no sidebar chrome
  if (isTerminal) {
    return (
      <div className="min-h-screen bg-[#111] flex justify-center">
        <div style={shellStyle} className="bg-black relative overflow-hidden">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111] flex justify-center">
      <div style={shellStyle} className="bg-black flex relative overflow-hidden">
        {/* Sidebar — only desktop size */}
        <aside className="hidden lg:flex flex-col w-[200px] border-r border-white/[0.06] shrink-0 bg-[#0a0a0a]">
          <div className="p-4 flex items-center gap-2 border-b border-white/[0.06]">
            <IconBull size={32} />
            <div>
              <div className="font-semibold text-[15px] text-white">TradeBULL</div>
              <div className="text-[9px] text-[#636366] uppercase tracking-wider">Education</div>
            </div>
          </div>
          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium',
                    isActive ? 'bg-white/[0.08] text-[#26a69a]' : 'text-[#a1a1a6] hover:bg-white/[0.04]'
                  )
                }
              >
                <item.icon size={17} />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="p-3 border-t border-white/[0.06]">
            <div className="text-[10px] text-[#636366]">Баланс</div>
            <div className="text-[15px] font-semibold text-[#26a69a] font-price">{balance}</div>
            <button onClick={handleLogout} className="mt-2 flex items-center gap-1.5 text-[12px] text-[#a1a1a6] hover:text-[#ef5350]">
              <IconLogout size={14} /> Выйти
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile header */}
          <div className="lg:hidden sticky top-0 z-40 bg-[#0a0a0a]/95 backdrop-blur border-b border-white/[0.06] px-3 h-11 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconBull size={26} />
              <span className="font-semibold text-[14px] text-white">TradeBULL</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-price text-[#26a69a]">{balance}</span>
              <button onClick={() => setMobileOpen(!mobileOpen)} className="p-1.5 text-white/80">
                {mobileOpen ? <IconClose size={20} /> : <IconMenu size={20} />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="lg:hidden absolute inset-0 z-30 pt-11 bg-black/95 backdrop-blur-xl">
              <nav className="p-3 space-y-0.5">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center gap-3 px-3 py-3 rounded-xl text-[14px]',
                        isActive ? 'bg-white/[0.08] text-[#26a69a]' : 'text-[#a1a1a6]'
                      )
                    }
                  >
                    <item.icon size={18} />
                    {item.label}
                  </NavLink>
                ))}
                <div className="pt-3 px-3 border-t border-white/[0.06] mt-2">
                  <div className="text-[11px] text-[#636366] mb-1">Размер интерфейса</div>
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(sizes).map(([key, s]) => (
                      <button
                        key={key}
                        onClick={() => setDevice(key)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] ${
                          device === key ? 'bg-[#26a69a] text-black' : 'bg-white/[0.06] text-[#a1a1a6]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-3 text-[#ef5350] w-full mt-1">
                  <IconLogout size={18} /> Выйти
                </button>
              </nav>
            </div>
          )}

          <main className="flex-1 overflow-y-auto">
            <div className="p-4 page-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default memo(Layout);

import { useEffect, useState, memo } from 'react';
import { challengesApi } from '../api/client';
import { Link } from 'react-router-dom';

function Challenges() {
  const [list, setList] = useState([]);

  useEffect(() => {
    challengesApi.list().then((r) => setList(r.data.challenges || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-semibold text-white">Челленджи</h1>
        <p className="text-[13px] text-[#636366]">Цель — дисциплина, не погоня за профитом</p>
      </div>
      <div className="space-y-3">
        {list.map((c) => (
          <div key={c.id} className={`card ${c.completed ? 'border border-[#26a69a]/30' : ''}`}>
            <div className="flex justify-between gap-2">
              <h3 className="font-semibold text-white text-[15px]">{c.title}</h3>
              <span className="text-[12px] text-[#26a69a]">+{c.rewardXp} XP</span>
            </div>
            <p className="text-[13px] text-[#a1a1a6] mt-1">{c.description}</p>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-[#636366] mb-1">
                <span>{c.current}/{c.target}</span>
                <span>{c.progressPct}%</span>
              </div>
              <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full bg-[#26a69a] rounded-full transition-all" style={{ width: `${c.progressPct}%` }} />
              </div>
            </div>
            {c.completed && <div className="text-[12px] text-[#26a69a] mt-2">Выполнено</div>}
          </div>
        ))}
      </div>
      <Link to="/terminal" className="btn-primary inline-block text-[13px]">Открыть терминал</Link>
    </div>
  );
}

export default memo(Challenges);

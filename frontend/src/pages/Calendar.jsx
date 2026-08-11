import { useEffect, useState, memo } from 'react';
import { calendarApi } from '../api/client';

const impactColor = { high: 'text-[#ef5350]', medium: 'text-[#ff9f0a]', low: 'text-[#636366]' };

function Calendar() {
  const [events, setEvents] = useState([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    calendarApi.list().then((r) => {
      setEvents(r.data.events || []);
      setNote(r.data.note || '');
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-semibold text-white">Экономический календарь</h1>
        <p className="text-[13px] text-[#636366]">{note || 'Учебные события'}</p>
      </div>
      <div className="space-y-2">
        {events.map((e) => (
          <div key={e.id} className="card flex justify-between gap-3">
            <div>
              <div className="font-medium text-white text-[14px]">{e.title}</div>
              <div className="text-[11px] text-[#636366] mt-0.5">
                {e.currency} · {new Date(e.at).toLocaleString('ru')}
              </div>
              <div className="text-[11px] text-[#a1a1a6] mt-1">
                Forecast {e.forecast} · Prev {e.previous}
              </div>
            </div>
            <span className={`text-[11px] font-semibold uppercase ${impactColor[e.impact] || ''}`}>
              {e.impact}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(Calendar);

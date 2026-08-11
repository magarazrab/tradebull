import { useEffect, useState, memo } from 'react';
import { journalApi } from '../api/client';

const TAGS = ['план', 'FOMO', 'месть', 'трендовый', 'контртренд', 'новости', 'ошибка', 'хорошо'];

function Journal() {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState([]);
  const [mood, setMood] = useState('calm');
  const [loading, setLoading] = useState(false);

  const load = () => journalApi.list().then((r) => setEntries(r.data)).catch(() => {});

  useEffect(() => { load(); }, []);

  const toggleTag = (t) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setLoading(true);
    try {
      await journalApi.create({ title, content, tags, mood, rating: 3 });
      setTitle('');
      setContent('');
      setTags([]);
      load();
    } catch {}
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-semibold text-white">Дневник сделок</h1>
        <p className="text-[13px] text-[#636366]">Фиксируйте эмоции и ошибки — так растёт дисциплина</p>
      </div>

      <form onSubmit={submit} className="card space-y-3">
        <input className="input-dark" placeholder="Заголовок (например: EURUSD ложный пробой)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input-dark min-h-[100px]" placeholder="Что было по плану? Что сделали не так? Чему научились?" value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="flex flex-wrap gap-1.5">
          {TAGS.map((t) => (
            <button key={t} type="button" onClick={() => toggleTag(t)}
              className={`px-2.5 py-1 rounded-lg text-[11px] ${tags.includes(t) ? 'bg-[#26a69a] text-black' : 'bg-white/[0.06] text-[#a1a1a6]'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {['calm', 'focused', 'anxious', 'revenge'].map((m) => (
            <button key={m} type="button" onClick={() => setMood(m)}
              className={`px-2.5 py-1 rounded-lg text-[11px] capitalize ${mood === m ? 'bg-white/[0.12] text-white' : 'bg-white/[0.04] text-[#636366]'}`}>
              {m}
            </button>
          ))}
        </div>
        <button type="submit" disabled={loading} className="btn-primary text-[13px]">{loading ? '...' : 'Сохранить запись'}</button>
      </form>

      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="card">
            <div className="flex justify-between gap-2">
              <h3 className="font-medium text-white text-[14px]">{e.title}</h3>
              <button className="text-[11px] text-[#ef5350]" onClick={async () => { await journalApi.remove(e.id); load(); }}>Удалить</button>
            </div>
            <p className="text-[13px] text-[#a1a1a6] mt-1 whitespace-pre-wrap">{e.content}</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {(e.tags || []).map((t) => (
                <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-white/[0.06] text-[#636366]">{t}</span>
              ))}
              {e.mood && <span className="text-[10px] text-[#636366]">· {e.mood}</span>}
            </div>
            <div className="text-[10px] text-[#48484a] mt-1">{new Date(e.createdAt).toLocaleString('ru')}</div>
          </div>
        ))}
        {!entries.length && <p className="text-[#636366] text-[13px]">Пока пусто. После сделки запишите, почему вошли.</p>}
      </div>
    </div>
  );
}

export default memo(Journal);

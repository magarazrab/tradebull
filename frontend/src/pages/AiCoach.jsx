import { useState, useRef, useEffect, memo } from 'react';
import { educationApi, tradingApi } from '../api/client';
import { IconBot, IconSend } from '../components/Icons';

function AiCoach() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'AI Coach TradeBULL. Разберём сделки, риск, психологию и графики. Для умного режима добавьте AI_API_KEY в Railway.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    tradingApi.stats().then((r) => setStats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));
      const { data } = await educationApi.aiCoach(userMsg, { stats }, history);
      // educationApi.aiCoach currently only takes message - fix via direct client
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: data.reply },
        {
          role: 'system',
          text: `${data.disclaimer || ''}${data.source === 'fallback' ? ' · fallback' : data.model ? ` · ${data.model}` : ''}`,
        },
      ]);
    } catch {
      setMessages((m) => [...m, { role: 'assistant', text: 'Не удалось получить ответ.' }]);
    }
    setLoading(false);
  };

  const quick = [
    'Как ставить Stop Loss?',
    'Разбери мою статистику',
    'Что такое тренд?',
    'Правила риск-менеджмента',
  ];

  return (
    <div className="max-w-2xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-3">
        <h1 className="text-[20px] font-semibold text-white flex items-center gap-2">
          <IconBot size={20} className="text-[#26a69a]" /> AI Coach
        </h1>
        <p className="text-[12px] text-[#636366]">Обучение · Без сигналов на реальные деньги</p>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {quick.map((q) => (
          <button key={q} onClick={() => setInput(q)} className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.06] text-[#a1a1a6]">
            {q}
          </button>
        ))}
      </div>

      <div className="card flex-1 overflow-y-auto space-y-3 mb-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[14px] leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#26a69a] text-black'
                  : m.role === 'system'
                  ? 'bg-transparent text-[#636366] text-[11px] italic'
                  : 'bg-white/[0.06] text-[#e5e5e5]'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && <div className="text-[#636366] text-[13px]">AI думает...</div>}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <input
          className="input-dark flex-1"
          placeholder="Вопрос по трейдингу..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
        />
        <button onClick={send} disabled={loading} className="btn-primary px-4">
          <IconSend size={16} />
        </button>
      </div>
    </div>
  );
}

export default memo(AiCoach);

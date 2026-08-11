/**
 * AI Coach — OpenAI-compatible API
 * Keys via env: AI_API_KEY, AI_API_BASE_URL, AI_MODEL
 */
const SYSTEM_PROMPT = `Ты AI Coach платформы TradeBULL — образовательной trading-платформы.
Правила:
- Только обучение. Никаких гарантий прибыли, сигналов «купи/продай» на реальные деньги.
- Объясняй просто, структурировано, на русском.
- Фокус: риск-менеджмент, психология, техника, разбор ошибок.
- Если пользователь просит «дай сигнал» — откажи и предложи учебный разбор сетапа.
- Можно разбирать виртуальные сделки симулятора TradeBULL.
- Используй списки и короткие абзацы.`;

export async function chatWithAI(userMessage, context = {}) {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_API_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  if (!apiKey || apiKey.includes('вставьте') || apiKey === 'your_key_here') {
    return {
      reply: fallbackReply(userMessage),
      source: 'fallback',
      disclaimer: 'AI ключ не настроен. Добавьте AI_API_KEY в переменные Railway. Ответ из встроенной базы знаний.',
    };
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
  ];
  if (context.stats) {
    messages.push({
      role: 'system',
      content: `Контекст ученика: баланс ${context.stats.balance}, winrate ${context.stats.winRate}%, сделок ${context.stats.totalTrades}, skill ${context.stats.tradingSkillScore}`,
    });
  }
  if (context.history?.length) {
    messages.push({ role: 'system', content: `Недавние сообщения: ${JSON.stringify(context.history.slice(-6))}` });
  }
  messages.push({ role: 'user', content: userMessage });

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.6,
        max_tokens: 800,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('AI API error', res.status, errText);
      return {
        reply: fallbackReply(userMessage),
        source: 'fallback',
        disclaimer: `AI API ошибка (${res.status}). Проверьте ключ и AI_API_BASE_URL. Показан запасной ответ.`,
      };
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || fallbackReply(userMessage);
    return {
      reply,
      source: 'ai',
      model,
      disclaimer: 'AI Coach только для обучения. Не финансовая рекомендация.',
    };
  } catch (err) {
    console.error('AI fetch error', err);
    return {
      reply: fallbackReply(userMessage),
      source: 'fallback',
      disclaimer: 'Сеть/AI недоступны. Запасной ответ из базы знаний TradeBULL.',
    };
  }
}

function fallbackReply(message) {
  const lower = (message || '').toLowerCase();
  if (lower.includes('свеч') || lower.includes('candle')) {
    return 'Японская свеча: Open, High, Low, Close. Зелёная — рост, красная — падение. Смотрите тело и тени: длинная нижняя тень часто намекает на откуп.';
  }
  if (lower.includes('риск') || lower.includes('stop') || lower.includes('sl')) {
    return 'Правило 1–2%: риск на сделку не больше 1–2% депозита. Stop Loss ставьте до входа. В TradeBULL используйте поля SL/TP в терминале.';
  }
  if (lower.includes('тренд')) {
    return 'Восходящий тренд — выше максимумы и минимумы. Нисходящий — ниже. Торгуйте в сторону тренда на старшем таймфрейме, входы уточняйте на младшем.';
  }
  if (lower.includes('ошиб') || lower.includes('проигр')) {
    return 'Запишите сделку в Дневник: план, эмоция, итог. Ищите повторяющиеся ошибки (FOMO, месть рынку). Skill Score растёт от дисциплины, не только от прибыли.';
  }
  if (lower.includes('марж') || lower.includes('плеч')) {
    return 'В учебном CFD TradeBULL маржа около 1% от номинала. Не открывайте объём, который «съедает» весь баланс при небольшом движении против вас.';
  }
  return `По запросу «${message}»: изучите уроки в разделе Обучение и потренируйтесь в Терминале на виртуальном счёте. Я не даю торговых сигналов на реальные деньги.`;
}

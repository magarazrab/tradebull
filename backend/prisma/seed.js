import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding TradeBULL database...');

  // Clean existing data (order matters)
  await prisma.adminLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.userAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.quizQuestion.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.userProgress.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.course.deleteMany();
  await prisma.position.deleteMany();
  await prisma.trade.deleteMany();
  await prisma.watchlistItem.deleteMany();
  await prisma.watchlist.deleteMany();
  await prisma.priceHistory.deleteMany();
  await prisma.instrument.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.appSetting.deleteMany();
  await prisma.challenge.deleteMany();

  const passwordHash = await bcrypt.hash('demo1234', 12);
  const adminHash = await bcrypt.hash('admin1234', 12);

  // Users
  const admin = await prisma.user.create({
    data: {
      email: 'admin@tradebull.app',
      username: 'admin',
      passwordHash: adminHash,
      role: 'ADMIN',
      profile: {
        create: {
          level: 5,
          xp: 5000,
          virtualBalance: 50000,
          tradingSkillScore: 92,
          knowledgeScore: 95,
          disciplineScore: 90,
          riskScore: 88,
          analysisScore: 94,
          stabilityScore: 91,
          simulatorScore: 93,
        },
      },
    },
  });

  const demo = await prisma.user.create({
    data: {
      email: 'demo@tradebull.app',
      username: 'demo',
      passwordHash,
      role: 'USER',
      profile: {
        create: {
          level: 2,
          xp: 450,
          virtualBalance: 10000,
          tradingSkillScore: 42,
          knowledgeScore: 55,
          disciplineScore: 40,
          riskScore: 38,
          analysisScore: 45,
          stabilityScore: 35,
          simulatorScore: 48,
        },
      },
    },
  });

  const instructor = await prisma.user.create({
    data: {
      email: 'instructor@tradebull.app',
      username: 'instructor',
      passwordHash,
      role: 'INSTRUCTOR',
      profile: {
        create: {
          level: 4,
          xp: 3200,
          virtualBalance: 25000,
          tradingSkillScore: 78,
        },
      },
    },
  });

  console.log('✅ Users created');

  // Instruments
  const instrumentsData = [
    { symbol: 'EURUSD', name: 'Euro / US Dollar', type: 'FOREX', basePrice: 1.0850, spread: 0.00015 },
    { symbol: 'GBPUSD', name: 'British Pound / US Dollar', type: 'FOREX', basePrice: 1.2650, spread: 0.00018 },
    { symbol: 'USDJPY', name: 'US Dollar / Japanese Yen', type: 'FOREX', basePrice: 149.50, spread: 0.02 },
    { symbol: 'AAPL', name: 'Apple Inc.', type: 'STOCK', basePrice: 185.50, spread: 0.05 },
    { symbol: 'TSLA', name: 'Tesla Inc.', type: 'STOCK', basePrice: 245.30, spread: 0.08 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', type: 'STOCK', basePrice: 378.20, spread: 0.06 },
    { symbol: 'SPX500', name: 'S&P 500 Index', type: 'INDEX', basePrice: 5120.5, spread: 0.5 },
    { symbol: 'NAS100', name: 'Nasdaq 100', type: 'INDEX', basePrice: 17850.0, spread: 1.0 },
    { symbol: 'XAUUSD', name: 'Gold vs US Dollar', type: 'COMMODITY', basePrice: 2325.50, spread: 0.35 },
    { symbol: 'WTI', name: 'Crude Oil WTI', type: 'COMMODITY', basePrice: 78.45, spread: 0.05 },
    { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', type: 'CRYPTO', basePrice: 64500, spread: 25 },
    { symbol: 'ETHUSD', name: 'Ethereum / US Dollar', type: 'CRYPTO', basePrice: 3450, spread: 2.5 },
    { symbol: 'SPY', name: 'SPDR S&P 500 ETF', type: 'ETF', basePrice: 512.30, spread: 0.03 },
    { symbol: 'QQQ', name: 'Invesco QQQ Trust', type: 'ETF', basePrice: 445.80, spread: 0.04 },
  ];

  const instruments = [];
  for (const data of instrumentsData) {
    const inst = await prisma.instrument.create({ data });
    instruments.push(inst);
  }
  console.log('✅ Instruments created');

  // Generate some price history for charts (last 200 candles)
  for (const inst of instruments) {
    let price = inst.basePrice;
    const now = Date.now();
    const candles = [];
    for (let i = 199; i >= 0; i--) {
      const change = (Math.random() - 0.48) * price * 0.008;
      const open = price;
      const close = price + change;
      const high = Math.max(open, close) * (1 + Math.random() * 0.003);
      const low = Math.min(open, close) * (1 - Math.random() * 0.003);
      const volume = Math.floor(Math.random() * 10000) + 500;
      candles.push({
        instrumentId: inst.id,
        timestamp: new Date(now - i * 3600 * 1000), // hourly
        open: +open.toFixed(5),
        high: +high.toFixed(5),
        low: +low.toFixed(5),
        close: +close.toFixed(5),
        volume,
      });
      price = close;
    }
    await prisma.priceHistory.createMany({ data: candles });
  }
  console.log('✅ Price history generated');

  // Courses & Lessons
  const coursesData = [
    {
      title: 'Основы финансовых рынков',
      slug: 'fundamentals',
      description: 'Введение в мир трейдинга: что такое рынки, участники, виды инструментов.',
      level: 1,
      order: 1,
      xpReward: 150,
      lessons: [
        {
          title: 'Что такое финансовый рынок?',
          slug: 'what-is-market',
          content: `# Что такое финансовый рынок?

Финансовый рынок — это площадка, где покупают и продают финансовые инструменты: валюту, акции, облигации, сырьё и криптовалюты.

## Основные участники
- **Розничные трейдеры** — частные лица
- **Институциональные инвесторы** — банки, фонды
- **Маркет-мейкеры** — обеспечивают ликвидность

## Почему важна симуляция?
В TradeBULL вы учитесь **без риска реальных денег**. Все сделки проходят на виртуальном счёте.

> Помните: прошлые результаты не гарантируют будущую прибыль.`,
          order: 1,
          xpReward: 30,
        },
        {
          title: 'Виды торговых инструментов',
          slug: 'instruments',
          content: `# Виды инструментов

1. **Forex** — валютные пары (EUR/USD, GBP/USD)
2. **Акции** — доли компаний (AAPL, TSLA)
3. **Индексы** — корзины акций (S&P 500)
4. **Товары** — золото, нефть
5. **Криптовалюты** — Bitcoin, Ethereum
6. **ETF** — биржевые фонды

В терминале TradeBULL вы можете практиковаться на всех этих типах.`,
          order: 2,
          xpReward: 30,
        },
      ],
    },
    {
      title: 'Свечи и графики',
      slug: 'candlesticks',
      description: 'Как читать японские свечи и понимать ценовое действие.',
      level: 1,
      order: 2,
      xpReward: 150,
      lessons: [
        {
          title: 'Японские свечи',
          slug: 'japanese-candles',
          content: `# Японские свечи

Каждая свеча показывает:
- **Open** — цена открытия
- **High** — максимум
- **Low** — минимум
- **Close** — цена закрытия

Зелёная (бычья) свеча: Close > Open  
Красная (медвежья) свеча: Close < Open

Тени (фитили) показывают диапазон колебаний цены.`,
          order: 1,
          xpReward: 35,
        },
      ],
    },
    {
      title: 'Тренды и уровни',
      slug: 'trends-levels',
      description: 'Определение тренда, поддержка и сопротивление.',
      level: 2,
      order: 3,
      xpReward: 200,
      lessons: [
        {
          title: 'Что такое тренд?',
          slug: 'what-is-trend',
          content: `# Тренд

- **Восходящий тренд** — серия более высоких максимумов и минимумов
- **Нисходящий тренд** — серия более низких максимумов и минимумов
- **Боковик** — цена движется в диапазоне

«Тренд — твой друг» — классическое правило трейдинга.`,
          order: 1,
          xpReward: 40,
        },
        {
          title: 'Поддержка и сопротивление',
          slug: 'support-resistance',
          content: `# Поддержка и сопротивление

**Поддержка** — уровень, от которого цена отскакивает вверх.  
**Сопротивление** — уровень, от которого цена отскакивает вниз.

Эти уровни часто совпадают с круглыми числами или предыдущими экстремумами.`,
          order: 2,
          xpReward: 40,
        },
      ],
    },
    {
      title: 'Риск-менеджмент',
      slug: 'risk-management',
      description: 'Как управлять риском и размером позиции.',
      level: 2,
      order: 4,
      xpReward: 250,
      lessons: [
        {
          title: 'Правило 1-2%',
          slug: 'risk-rule',
          content: `# Правило риска 1–2%

Никогда не рискуйте более чем 1–2% от капитала в одной сделке.

Пример: баланс $10 000 → максимальный риск $100–200 на сделку.

Это основа долгосрочного выживания на рынке.`,
          order: 1,
          xpReward: 50,
        },
        {
          title: 'Stop Loss и Take Profit',
          slug: 'sl-tp',
          content: `# Stop Loss и Take Profit

**Stop Loss** — автоматическое закрытие убыточной позиции.  
**Take Profit** — фиксация прибыли.

Всегда определяйте SL и TP **до** входа в сделку.`,
          order: 2,
          xpReward: 50,
        },
      ],
    },
    {
      title: 'Технический анализ',
      slug: 'technical-analysis',
      description: 'Индикаторы, паттерны и анализ графиков.',
      level: 3,
      order: 5,
      xpReward: 300,
      lessons: [
        {
          title: 'Основные индикаторы',
          slug: 'indicators',
          content: `# Популярные индикаторы

- **Moving Average (MA)** — скользящая средняя
- **RSI** — индекс относительной силы
- **MACD** — схождение/расхождение скользящих
- **Bollinger Bands** — полосы Боллинджера
- **Volume** — объём

Индикаторы — вспомогательный инструмент, а не «святая грааль».`,
          order: 1,
          xpReward: 60,
        },
      ],
    },
    {
      title: 'Психология трейдинга',
      slug: 'psychology',
      description: 'Эмоции, дисциплина и торговый план.',
      level: 3,
      order: 6,
      xpReward: 250,
      lessons: [
        {
          title: 'Эмоции в трейдинге',
          slug: 'emotions',
          content: `# Психология

Главные враги трейдера:
- Жадность
- Страх
- FOMO
- Месть рынку

Дисциплина и торговый план важнее любой стратегии.`,
          order: 1,
          xpReward: 55,
        },
      ],
    },
    {
      title: 'Продвинутые стратегии',
      slug: 'advanced-strategies',
      description: 'Комплексные подходы и управление капиталом.',
      level: 4,
      order: 7,
      xpReward: 400,
      lessons: [
        {
          title: 'Создание торгового плана',
          slug: 'trading-plan',
          content: `# Торговый план

Хороший план включает:
1. Рынки и таймфреймы
2. Критерии входа
3. Критерии выхода (SL/TP)
4. Размер позиции
5. Максимальное количество сделок в день
6. Правила перерыва после серии убытков`,
          order: 1,
          xpReward: 80,
        },
      ],
    },
    {
      title: 'Профессиональный уровень',
      slug: 'professional',
      description: 'Анализ ошибок, статистика и путь к мастерству.',
      level: 5,
      order: 8,
      xpReward: 500,
      lessons: [
        {
          title: 'Анализ ошибок и статистика',
          slug: 'error-analysis',
          content: `# Анализ результатов

Регулярно анализируйте:
- Win Rate
- Profit Factor
- Max Drawdown
- Средний выигрыш / средний проигрыш
- Risk/Reward

TradeBULL предоставляет профессиональную статистику в разделе «Портфель».`,
          order: 1,
          xpReward: 100,
        },
      ],
    },
  ];

  for (const courseData of coursesData) {
    const { lessons, ...courseInfo } = courseData;
    const course = await prisma.course.create({ data: courseInfo });
    for (const lessonData of lessons) {
      const lesson = await prisma.lesson.create({
        data: { ...lessonData, courseId: course.id },
      });
      // Add a simple quiz for each lesson
      const quiz = await prisma.quiz.create({
        data: {
          lessonId: lesson.id,
          title: `Тест: ${lesson.title}`,
          passingScore: 70,
          questions: {
            create: [
              {
                question: `Основная идея урока «${lesson.title}»?`,
                options: [
                  'Правильный ответ связан с темой урока',
                  'Случайный вариант А',
                  'Случайный вариант Б',
                  'Случайный вариант В',
                ],
                correctIndex: 0,
                explanation: 'Это ключевой тезис урока.',
                order: 1,
              },
              {
                question: 'Что важнее всего в трейдинге для новичка?',
                options: [
                  'Гарантированная прибыль',
                  'Риск-менеджмент и обучение',
                  'Максимальное кредитное плечо',
                  'Торговля на все деньги',
                ],
                correctIndex: 1,
                explanation: 'Обучение и управление риском — фундамент.',
                order: 2,
              },
            ],
          },
        },
      });
    }
  }
  console.log('✅ Courses and lessons created');

  // Achievements
  const achievements = [
    { code: 'FIRST_TRADE', title: 'Первая сделка', description: 'Откройте свою первую виртуальную сделку', xpReward: 50, condition: { type: 'trades', count: 1 } },
    { code: 'TEN_TRADES', title: '10 сделок', description: 'Совершите 10 сделок в симуляторе', xpReward: 100, condition: { type: 'trades', count: 10 } },
    { code: 'FIRST_LESSON', title: 'Первый урок', description: 'Завершите первый урок', xpReward: 30, condition: { type: 'lessons', count: 1 } },
    { code: 'BEGINNER_CERT', title: 'Beginner Trader', description: 'Завершите уровень Beginner', xpReward: 200, condition: { type: 'level', level: 1 } },
    { code: 'WIN_STREAK_3', title: 'Серия из 3 побед', description: 'Закройте 3 прибыльные сделки подряд', xpReward: 150, condition: { type: 'win_streak', count: 3 } },
    { code: 'RISK_MASTER', title: 'Мастер риска', description: 'Никогда не рискуйте больше 2% в 20 сделках', xpReward: 200, condition: { type: 'risk', maxPercent: 2 } },
  ];

  for (const a of achievements) {
    await prisma.achievement.create({ data: a });
  }
  console.log('✅ Achievements created');

  // Settings
  await prisma.appSetting.createMany({
    data: [
      { key: 'app_name', value: 'TradeBULL' },
      { key: 'default_balance', value: 10000 },
      { key: 'max_leverage', value: 1 },
      { key: 'maintenance_mode', value: false },
      { key: 'social', value: {
        telegram: 'https://t.me/tradebull',
        youtube: '',
        instagram: '',
        twitter: '',
        discord: '',
        website: 'https://tradebull.app',
      }},
      { key: 'support_email', value: 'support@tradebull.app' },
    ],
  });

  // Challenges
  await prisma.challenge.create({
    data: {
      title: 'Первые 5 сделок',
      description: 'Откройте и закройте 5 сделок в симуляторе с соблюдением риск-менеджмента.',
      rules: { minTrades: 5, maxRiskPercent: 2 },
      rewardXp: 150,
      isActive: true,
    },
  });

  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('Demo accounts:');
  console.log('  User:  demo@tradebull.app / demo1234');
  console.log('  Admin: admin@tradebull.app / admin1234');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

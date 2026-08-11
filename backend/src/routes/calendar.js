import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();

/** Demo economic calendar — educational */
router.get('/', authenticate, (req, res) => {
  const now = Date.now();
  const day = 86400000;
  const events = [
    { id: '1', title: 'US Non-Farm Payrolls', impact: 'high', currency: 'USD', at: new Date(now + day).toISOString(), forecast: '180K', previous: '175K' },
    { id: '2', title: 'ECB Interest Rate Decision', impact: 'high', currency: 'EUR', at: new Date(now + day * 2).toISOString(), forecast: '3.75%', previous: '3.75%' },
    { id: '3', title: 'UK CPI y/y', impact: 'medium', currency: 'GBP', at: new Date(now + day * 1.5).toISOString(), forecast: '2.1%', previous: '2.3%' },
    { id: '4', title: 'Japan BoJ Policy Rate', impact: 'high', currency: 'JPY', at: new Date(now + day * 3).toISOString(), forecast: '0.25%', previous: '0.25%' },
    { id: '5', title: 'Crude Oil Inventories', impact: 'medium', currency: 'USD', at: new Date(now + day * 0.5).toISOString(), forecast: '-1.2M', previous: '-0.8M' },
    { id: '6', title: 'Fed Chair Speech', impact: 'high', currency: 'USD', at: new Date(now + day * 4).toISOString(), forecast: '—', previous: '—' },
    { id: '7', title: 'EU Retail Sales', impact: 'low', currency: 'EUR', at: new Date(now + day * 2.2).toISOString(), forecast: '0.2%', previous: '0.1%' },
  ];
  res.json({
    events,
    note: 'Учебный календарь. Перед новостями high-impact снижайте риск в симуляторе.',
  });
});

export default router;

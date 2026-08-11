import { memo } from 'react';
import { Link } from 'react-router-dom';
import { IconChart, IconBriefcase } from '../components/Icons';

function Practice() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold text-white tracking-tight">Практика · Trading Simulator</h1>
        <p className="text-[13px] text-[#636366] mt-0.5">
          Тренируйтесь на виртуальном счёте $10,000. Реальные деньги не используются.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <Link to="/terminal" className="card hover:border-white/[0.12] transition-colors group">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#30d158]/15 flex items-center justify-center text-[#30d158]">
              <IconChart size={18} />
            </div>
            <h2 className="font-semibold text-white">Открыть терминал</h2>
          </div>
          <p className="text-[13px] text-[#a1a1a6]">
            Свечной график, ордера, SL/TP и позиции в учебном режиме.
          </p>
        </Link>

        <Link to="/portfolio" className="card hover:border-white/[0.12] transition-colors">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-[#a1a1a6]">
              <IconBriefcase size={18} />
            </div>
            <h2 className="font-semibold text-white">Статистика</h2>
          </div>
          <p className="text-[13px] text-[#a1a1a6]">
            Win Rate, Profit Factor и детальный разбор сделок.
          </p>
        </Link>
      </div>

      <div className="card">
        <h3 className="font-semibold text-white mb-2">Правила симулятора</h3>
        <ul className="text-[13px] text-[#a1a1a6] space-y-1 list-disc ml-4">
          <li>Все сделки виртуальные — реальных денег нет.</li>
          <li>Спреды и комиссии симулируются для реализма.</li>
          <li>Цены на основе демо/исторических данных.</li>
          <li>Соблюдайте риск-менеджмент: 1–2% на сделку.</li>
        </ul>
      </div>
    </div>
  );
}

export default memo(Practice);

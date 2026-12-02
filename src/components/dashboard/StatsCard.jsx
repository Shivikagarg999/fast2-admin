import React from 'react';

const StatsCard = ({ title, value, change, icon, isCurrency = false }) => {
  const changeType = change >= 0 ? 'positive' : 'negative';

  return (
    <div className="glass lift fade-up rounded-2xl p-5 text-slate-900 dark:text-slate-100">
      <div className="flex items-center justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-gold-100 dark:bg-gold-900/30 text-gold-700 dark:text-gold-300 flex items-center justify-center text-lg">
          {icon}
        </div>
        {change !== undefined && change !== null && (
          <div
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              changeType === 'positive'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300'
            }`}
          >
            {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
          </div>
        )}
      </div>
      <div>
        <div className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isCurrency ? value : Number(value || 0).toLocaleString()}
        </div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{title}</div>
      </div>
    </div>
  );
};

export default StatsCard;

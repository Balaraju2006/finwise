'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

const CATEGORY_COLORS: Record<string, string> = {
  food: 'bg-orange-100 text-orange-700',
  transport: 'bg-blue-100 text-blue-700',
  entertainment: 'bg-purple-100 text-purple-700',
  utilities: 'bg-yellow-100 text-yellow-700',
  health: 'bg-green-100 text-green-700',
  shopping: 'bg-pink-100 text-pink-700',
  other: 'bg-gray-100 text-gray-700',
};

const ALERT_STYLES: Record<string, string> = {
  danger: 'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<number>>(new Set());
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    api.transactions.summary(month).then(setSummary).catch(console.error);
    api.advisor.alerts().then(setAlerts).catch(console.error);
  }, [month]);

  const savings = summary ? summary.totalIncome - summary.totalExpense : 0;
  const savingsRate = summary?.totalIncome > 0 ? ((savings / summary.totalIncome) * 100).toFixed(1) : '0';
  const visibleAlerts = alerts.filter((_, i) => !dismissedAlerts.has(i));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Good day, {user?.name?.split(' ')[0]} 👋</h2>
          <p className="text-gray-500 text-sm mt-1">Here's your financial snapshot</p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Smart Alerts */}
      {visibleAlerts.length > 0 && (
        <div className="space-y-2 mb-6">
          {visibleAlerts.map((alert, i) => (
            <div key={i} className={`border rounded-xl px-4 py-3 flex items-start gap-3 ${ALERT_STYLES[alert.level]}`}>
              <span className="text-xl flex-shrink-0 mt-0.5">{alert.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{alert.title}</p>
                <p className="text-sm opacity-90 mt-0.5">{alert.message}</p>
                <p className="text-xs font-medium mt-1 opacity-75">👉 {alert.action}</p>
              </div>
              <button
                onClick={() => setDismissedAlerts(new Set([...dismissedAlerts, i]))}
                className="text-current opacity-40 hover:opacity-70 transition flex-shrink-0 text-lg leading-none"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Monthly Income', value: `₹${(user?.monthlyIncome ?? 0).toLocaleString('en-IN')}`, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total Expenses', value: `₹${(summary?.totalExpense ?? 0).toLocaleString('en-IN')}`, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Net Savings', value: `₹${savings.toLocaleString('en-IN')}`, color: savings >= 0 ? 'text-indigo-600' : 'text-red-600', bg: 'bg-indigo-50' },
          { label: 'Savings Rate', value: `${savingsRate}%`, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-xl p-5`}>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{card.label}</p>
            <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Category breakdown */}
      {summary?.byCategory && Object.keys(summary.byCategory).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Spending by Category</h3>
          <div className="space-y-3">
            {Object.entries(summary.byCategory)
              .sort(([, a], [, b]) => (b as number) - (a as number))
              .map(([cat, amt]) => {
                const pct = summary.totalExpense > 0 ? ((amt as number) / summary.totalExpense) * 100 : 0;
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[cat] ?? 'bg-gray-100 text-gray-700'}`}>
                        {cat}
                      </span>
                      <span className="text-gray-700 font-medium">₹{(amt as number).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full">
                      <div className="h-2 bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

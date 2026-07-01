'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function GoalsPage() {
  const { user, refreshUser } = useAuth();
  const [income, setIncome] = useState('');
  const [savingsGoal, setSavingsGoal] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setIncome(String(user.monthlyIncome ?? ''));
      setSavingsGoal(String(user.savingsGoal ?? ''));
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.user.update({ monthlyIncome: Number(income), savingsGoal: Number(savingsGoal) });
      await refreshUser();
      alert('Settings saved!');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const progress = user?.savingsGoal > 0
    ? Math.min(100, ((user?.monthlyIncome - 0) / user?.savingsGoal) * 100)
    : 0;

  return (
    <div className="p-8 max-w-xl">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Financial Goals</h2>

      <div className="bg-white rounded-xl border border-gray-100 p-6 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Monthly Savings Goal</h3>
        {user?.savingsGoal > 0 && (
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-500 mb-1">
              <span>Target: ₹{user.savingsGoal.toLocaleString('en-IN')}</span>
              <span>{progress.toFixed(0)}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full">
              <div className="h-3 bg-indigo-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Income (₹)</label>
            <input
              type="number"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="50000"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Savings Goal (₹)</label>
            <input
              type="number"
              value={savingsGoal}
              onChange={(e) => setSavingsGoal(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="10000"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {saving ? 'Saving...' : 'Save Goals'}
          </button>
        </form>
      </div>

      <div className="bg-indigo-50 rounded-xl p-5 border border-indigo-100">
        <h4 className="font-medium text-indigo-800 mb-2">💡 Quick Tips</h4>
        <ul className="text-sm text-indigo-700 space-y-1">
          <li>• Aim to save at least 20% of your monthly income</li>
          <li>• Build an emergency fund of 3–6 months of expenses</li>
          <li>• Use the AI Advisor to get personalized savings plans</li>
        </ul>
      </div>
    </div>
  );
}

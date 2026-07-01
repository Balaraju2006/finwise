import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface SmartAlert {
  type: 'overspending' | 'goal_risk' | 'category_spike' | 'low_savings';
  level: 'warning' | 'danger' | 'info';
  emoji: string;
  title: string;
  message: string;
  action: string;
}

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  async getAlerts(userId: string): Promise<SmartAlert[]> {
    const alerts: SmartAlert[] = [];
    const now = new Date();

    // ── Weekly spending comparison ──────────────────────────────────────────
    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(now.getDate() - now.getDay());
    thisWeekStart.setHours(0, 0, 0, 0);

    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(thisWeekStart);

    const [thisWeekTx, lastWeekTx] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId, type: 'expense', date: { gte: thisWeekStart } },
      }),
      this.prisma.transaction.findMany({
        where: { userId, type: 'expense', date: { gte: lastWeekStart, lt: lastWeekEnd } },
      }),
    ]);

    const thisWeekTotal = thisWeekTx.reduce((s, t) => s + t.amount, 0);
    const lastWeekTotal = lastWeekTx.reduce((s, t) => s + t.amount, 0);

    if (lastWeekTotal > 0 && thisWeekTotal > lastWeekTotal * 1.3) {
      const pct = Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100);
      const over = thisWeekTotal - lastWeekTotal;
      alerts.push({
        type: 'overspending',
        level: pct > 60 ? 'danger' : 'warning',
        emoji: '🚨',
        title: 'Weekly Overspending Alert',
        message: `You've spent ₹${thisWeekTotal.toLocaleString('en-IN')} this week — ${pct}% more than last week's ₹${lastWeekTotal.toLocaleString('en-IN')}.`,
        action: `Cut ₹${Math.ceil(over / 7).toLocaleString('en-IN')}/day to get back on track.`,
      });
    }

    // ── Monthly savings goal risk ───────────────────────────────────────────
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysPassed = now.getDate();
    const daysLeft = daysInMonth - daysPassed;

    const monthTx = await this.prisma.transaction.findMany({
      where: { userId, date: { gte: monthStart } },
    });

    const monthExpense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const monthIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const effectiveIncome = monthIncome || (user?.monthlyIncome ?? 0);
    const currentSavings = effectiveIncome - monthExpense;

    if (user?.savingsGoal && user.savingsGoal > 0 && currentSavings < user.savingsGoal) {
      const shortfall = user.savingsGoal - currentSavings;
      const dailyCut = daysLeft > 0 ? Math.ceil(shortfall / daysLeft) : shortfall;
      alerts.push({
        type: 'goal_risk',
        level: shortfall > user.savingsGoal * 0.5 ? 'danger' : 'warning',
        emoji: '🎯',
        title: 'Savings Goal at Risk',
        message: `You're ₹${shortfall.toLocaleString('en-IN')} short of your ₹${user.savingsGoal.toLocaleString('en-IN')} savings goal with ${daysLeft} days left.`,
        action: `Reduce spending by ₹${dailyCut.toLocaleString('en-IN')}/day to hit your goal.`,
      });
    }

    // ── Category spike detection ────────────────────────────────────────────
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);

    const lastMonthTx = await this.prisma.transaction.findMany({
      where: { userId, type: 'expense', date: { gte: lastMonthStart, lt: lastMonthEnd } },
    });

    const byCategory = (txs: typeof monthTx) =>
      txs.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] ?? 0) + t.amount;
        return acc;
      }, {} as Record<string, number>);

    const thisCats = byCategory(monthTx.filter(t => t.type === 'expense'));
    const lastCats = byCategory(lastMonthTx);

    for (const [cat, amt] of Object.entries(thisCats) as [string, number][]) {
      const prev = lastCats[cat] ?? 0;
      if (prev > 0 && amt > prev * 1.5 && amt > 1000) {
        const pct = Math.round(((amt - prev) / prev) * 100);
        alerts.push({
          type: 'category_spike',
          level: 'warning',
          emoji: '📈',
          title: `${cat.charAt(0).toUpperCase() + cat.slice(1)} Spending Spike`,
          message: `Your ${cat} spending is up ${pct}% vs last month (₹${amt.toLocaleString('en-IN')} vs ₹${prev.toLocaleString('en-IN')}).`,
          action: `Try to keep ${cat} under ₹${Math.ceil(prev * 1.1).toLocaleString('en-IN')} for the rest of the month.`,
        });
        break; // max 1 category spike alert
      }
    }

    // ── Low savings rate ────────────────────────────────────────────────────
    if (effectiveIncome > 0 && monthExpense > 0) {
      const savingsRate = ((effectiveIncome - monthExpense) / effectiveIncome) * 100;
      if (savingsRate < 10 && savingsRate > -100) {
        alerts.push({
          type: 'low_savings',
          level: savingsRate < 0 ? 'danger' : 'warning',
          emoji: '💸',
          title: savingsRate < 0 ? 'Spending Exceeds Income' : 'Low Savings Rate',
          message: savingsRate < 0
            ? `You've spent ₹${(monthExpense - effectiveIncome).toLocaleString('en-IN')} more than your income this month.`
            : `Your savings rate is only ${savingsRate.toFixed(1)}% — well below the recommended 20%.`,
          action: `Aim to save ₹${Math.ceil(effectiveIncome * 0.2).toLocaleString('en-IN')} (20% of income) each month.`,
        });
      }
    }

    return alerts;
  }
}

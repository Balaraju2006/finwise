import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  create(userId: string, dto: CreateTransactionDto) {
    return this.prisma.transaction.create({
      data: { ...dto, userId, date: dto.date ? new Date(dto.date) : new Date() },
    });
  }

  findAll(userId: string, month?: string) {
    const where: any = { userId };
    if (month) {
      const start = new Date(`${month}-01`);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);
      where.date = { gte: start, lte: end };
    }
    return this.prisma.transaction.findMany({ where, orderBy: { date: 'desc' } });
  }

  delete(id: string, userId: string) {
    return this.prisma.transaction.deleteMany({ where: { id, userId } });
  }

  async getSummary(userId: string, month: string) {
    const transactions = await this.findAll(userId, month);
    const expenses = transactions.filter((t) => t.type === 'expense');
    const income = transactions.filter((t) => t.type === 'income');

    const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
    const totalIncome = income.reduce((s, t) => s + t.amount, 0);

    const byCategory: Record<string, number> = {};
    for (const t of expenses) {
      byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amount;
    }

    return { totalExpense, totalIncome, byCategory, transactions };
  }
}

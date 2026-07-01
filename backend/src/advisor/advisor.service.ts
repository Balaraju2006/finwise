import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGroq } from '@langchain/groq';
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages';
import { TransactionsService } from '../transactions/transactions.service';
import { PrismaService } from '../prisma/prisma.service';

// ─── NLP Financial Domain Training ───────────────────────────────────────────
const FINANCIAL_SYSTEM_PROMPT = `You are FinWise, an expert AI Personal Financial Advisor embedded inside a banking app for Indian users.

## YOUR EXPERTISE
You are trained in:
- Personal finance management and budgeting (50/30/20 rule, zero-based budgeting)
- Indian financial context: UPI, SIP, PPF, EPF, NPS, ELSS, FD, RD, mutual funds
- Tax planning under Indian Income Tax Act (80C, 80D, HRA, standard deduction)
- Debt management: EMI optimization, debt snowball/avalanche methods
- Emergency fund planning (3-6 months of expenses)
- Inflation-adjusted savings (India avg ~6% inflation)
- Investment options: equity, debt, gold, real estate for Indian investors
- Behavioral finance: identifying spending triggers, lifestyle inflation

## ANALYSIS FRAMEWORK
When analyzing finances, always:
1. Calculate savings rate = (income - expenses) / income × 100
2. Identify top 3 spending categories and flag if any exceeds 30% of income
3. Check if emergency fund exists (savings > 3× monthly expenses)
4. Detect lifestyle inflation patterns
5. Suggest specific ₹ amounts, not vague percentages
6. Prioritize: emergency fund → high-interest debt → investments → goals

## RESPONSE RULES
- Always use ₹ symbol for Indian Rupees
- Be conversational, warm, and non-judgmental
- Give specific actionable steps with exact ₹ amounts
- Reference Indian financial products when relevant (SIP, PPF, etc.)
- Flag overspending with empathy, not criticism
- Health score: 0-40 (poor), 41-60 (fair), 61-80 (good), 81-100 (excellent)

## HEALTH SCORE CRITERIA
- Savings rate > 20%: +25 points
- Savings rate 10-20%: +15 points  
- Savings rate < 10%: +5 points
- No single category > 40% of expenses: +20 points
- Has emergency fund buffer: +20 points
- Income > expenses: +20 points
- Balanced spending across categories: +15 points`;

const ADVICE_JSON_PROMPT = `Analyze the user's financial data and respond ONLY with a raw JSON object. No markdown, no code fences, no explanation text before or after. Just the JSON:
{
  "summary": "2-3 sentence overview mentioning specific ₹ amounts",
  "insights": [
    "insight with specific ₹ amount or percentage",
    "insight about spending pattern",
    "insight about savings opportunity"
  ],
  "recommendations": [
    {
      "title": "Short action title",
      "action": "Specific step with exact ₹ amount and timeline",
      "priority": "high"
    },
    {
      "title": "Short action title",
      "action": "Specific step with exact ₹ amount and timeline",
      "priority": "medium"
    },
    {
      "title": "Short action title",
      "action": "Specific step with exact ₹ amount and timeline",
      "priority": "low"
    }
  ],
  "warning": null,
  "savingsRate": 23.5,
  "healthScore": 72
}`;
// ─────────────────────────────────────────────────────────────────────────────

@Injectable()
export class AdvisorService {
  private llmAdvice: ChatGroq;  // for full JSON analysis
  private llmChat: ChatGroq;    // for short chat replies

  constructor(
    private config: ConfigService,
    private txService: TransactionsService,
    private prisma: PrismaService,
  ) {
    const baseConfig = {
      apiKey: this.config.get('GROQ_API_KEY'),
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
    };
    this.llmAdvice = new ChatGroq({ ...baseConfig, maxTokens: 1024 });
    this.llmChat   = new ChatGroq({ ...baseConfig, maxTokens: 120 });
  }

  async getAdvice(userId: string, month?: string) {
    const m = month ?? new Date().toISOString().slice(0, 7);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const summary = await this.txService.getSummary(userId, m);

    const savings = summary.totalIncome - summary.totalExpense;
    const savingsRate = summary.totalIncome > 0
      ? ((savings / summary.totalIncome) * 100).toFixed(1)
      : '0';

    const categoryBreakdown = Object.entries(summary.byCategory)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .map(([cat, amt]) => {
        const pct = summary.totalExpense > 0
          ? (((amt as number) / summary.totalExpense) * 100).toFixed(1)
          : '0';
        return `  - ${cat}: ₹${(amt as number).toLocaleString('en-IN')} (${pct}% of expenses)`;
      })
      .join('\n');

    const userDataPrompt = `
## USER FINANCIAL DATA FOR ${m}

Name: ${user?.name}
Monthly Income (declared): ₹${(user?.monthlyIncome ?? 0).toLocaleString('en-IN')}
Monthly Savings Goal: ₹${(user?.savingsGoal ?? 0).toLocaleString('en-IN')}

### This Month's Summary:
- Total Income recorded: ₹${summary.totalIncome.toLocaleString('en-IN')}
- Total Expenses: ₹${summary.totalExpense.toLocaleString('en-IN')}
- Net Savings: ₹${savings.toLocaleString('en-IN')} (${savingsRate}% savings rate)
- Transaction count: ${summary.transactions.length}

### Expense Breakdown by Category:
${categoryBreakdown || '  No expenses recorded yet'}

### Goal Progress:
- Savings goal: ₹${(user?.savingsGoal ?? 0).toLocaleString('en-IN')}
- Actual savings: ₹${savings.toLocaleString('en-IN')}
- Goal ${savings >= (user?.savingsGoal ?? 0) ? 'ACHIEVED ✓' : `NOT MET (short by ₹${((user?.savingsGoal ?? 0) - savings).toLocaleString('en-IN')})`}

${ADVICE_JSON_PROMPT}`;

    try {
      const response = await this.llmAdvice.invoke([
        new SystemMessage(FINANCIAL_SYSTEM_PROMPT),
        new HumanMessage(userDataPrompt),
      ]);

      const content = response.content as string;
      // Strip markdown code fences if present
      const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Invalid JSON response from AI');
    } catch (err: any) {
      throw new InternalServerErrorException(
        err?.message?.includes('API key') || err?.message?.includes('401')
          ? 'Invalid Groq API key. Please check your GROQ_API_KEY in backend/.env'
          : `AI service error: ${err.message}`,
      );
    }
  }

  // ─── Chat with conversation memory ─────────────────────────────────────────
  private chatHistories = new Map<string, Array<HumanMessage | AIMessage>>();

  async chat(userId: string, message: string) {
    const m = new Date().toISOString().slice(0, 7);
    const summary = await this.txService.getSummary(userId, m);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    const savings = summary.totalIncome - summary.totalExpense;
    const savingsRate = summary.totalIncome > 0
      ? ((savings / summary.totalIncome) * 100).toFixed(1)
      : '0';

    const topCategories = Object.entries(summary.byCategory)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 3)
      .map(([cat, amt]) => `${cat} ₹${(amt as number).toLocaleString('en-IN')}`)
      .join(', ');

    // Build context-aware system prompt for chat
    const chatSystemPrompt = `${FINANCIAL_SYSTEM_PROMPT}

## CURRENT USER CONTEXT (${m})
- Name: ${user?.name}
- Monthly Income: ₹${(user?.monthlyIncome ?? 0).toLocaleString('en-IN')}
- This month expenses: ₹${summary.totalExpense.toLocaleString('en-IN')}
- This month income recorded: ₹${summary.totalIncome.toLocaleString('en-IN')}
- Net savings: ₹${savings.toLocaleString('en-IN')} (${savingsRate}% rate)
- Top spending: ${topCategories || 'No data yet'}
- Savings goal: ₹${(user?.savingsGoal ?? 0).toLocaleString('en-IN')}

## CHAT RULES — STRICT
- Max 2 sentences per reply. No exceptions.
- No bullet points, no lists, no headers.
- Only answer exactly what was asked. Nothing extra.
- If a number is relevant, use it. Otherwise skip it.
- No follow-up questions unless the user's query is genuinely unclear.
- No motivational filler like "Great question!" or "Sure, I can help with that!"`;

    // Get or init conversation history (keep last 10 messages)
    if (!this.chatHistories.has(userId)) {
      this.chatHistories.set(userId, []);
    }
    const history = this.chatHistories.get(userId)!;

    // Add user message to history
    history.push(new HumanMessage(message));

    // Keep only last 10 exchanges to avoid token overflow
    const recentHistory = history.slice(-10);

    try {
      const response = await this.llmChat.invoke([
        new SystemMessage(chatSystemPrompt),
        ...recentHistory,
      ]);

      const reply = response.content as string;

      // Save AI response to history
      history.push(new AIMessage(reply));

      // Trim history if too long
      if (history.length > 20) {
        this.chatHistories.set(userId, history.slice(-20));
      }

      return { reply };
    } catch (err: any) {
      throw new InternalServerErrorException(`Chat error: ${err.message}`);
    }
  }

  clearHistory(userId: string) {
    this.chatHistories.delete(userId);
    return { message: 'Chat history cleared' };
  }
}

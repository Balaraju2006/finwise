'use client';
import { useState, useRef, useEffect } from 'react';
import { api } from '@/lib/api';

interface Message { role: 'user' | 'ai'; text: string; }

const SUGGESTED_QUESTIONS = [
  'How can I save more this month?',
  'Where am I overspending?',
  'Should I start a SIP investment?',
  'How do I build an emergency fund?',
  'What is the 50/30/20 rule for my income?',
];

export default function AdvisorPage() {
  const [advice, setAdvice] = useState<any>(null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [adviceError, setAdviceError] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', text: 'Hi! I\'m FinWise, your AI financial advisor trained in Indian personal finance. Ask me anything — budgeting, investments, SIP, tax saving, or just how to spend smarter this month.' },
  ]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const getAdvice = async () => {
    setLoadingAdvice(true);
    setAdviceError('');
    setAdvice(null);
    try {
      const data = await api.advisor.advice(month);
      setAdvice(data);
    } catch (err: any) {
      setAdviceError(err.message ?? 'Failed to get advice. Please try again.');
    } finally {
      setLoadingAdvice(false);
    }
  };

  const sendMessage = async (text?: string) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: userMsg }]);
    setChatLoading(true);
    try {
      const { reply } = await api.advisor.chat(userMsg);
      setMessages((m) => [...m, { role: 'ai', text: reply as string }]);
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'ai', text: `⚠️ ${err.message ?? 'Something went wrong. Please try again.'}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  const clearChat = async () => {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/advisor/chat/history`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
    } catch {}
    setMessages([{ role: 'ai', text: 'Chat history cleared. How can I help you?' }]);
  };

  const priorityStyle = (p: string) =>
    p === 'high' ? 'border-l-4 border-red-400 bg-red-50' :
    p === 'medium' ? 'border-l-4 border-yellow-400 bg-yellow-50' :
    'border-l-4 border-green-400 bg-green-50';

  const priorityBadge = (p: string) =>
    p === 'high' ? 'bg-red-100 text-red-700' :
    p === 'medium' ? 'bg-yellow-100 text-yellow-700' :
    'bg-green-100 text-green-700';

  const scoreColor = (s: number) =>
    s >= 80 ? 'text-green-600' : s >= 60 ? 'text-indigo-600' : s >= 40 ? 'text-yellow-600' : 'text-red-600';

  const scoreLabel = (s: number) =>
    s >= 80 ? 'Excellent' : s >= 60 ? 'Good' : s >= 40 ? 'Fair' : 'Needs Work';

  return (
    <div className="flex h-full gap-0">
      {/* Left: AI Analysis Panel */}
      <div className="flex-1 overflow-y-auto p-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">AI Financial Advisor</h2>
            <p className="text-sm text-gray-400 mt-0.5">Powered by Llama 3.3 · Trained on Indian finance</p>
          </div>
          <div className="flex gap-3 items-center">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={getAdvice}
              disabled={loadingAdvice}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition flex items-center gap-2"
            >
              {loadingAdvice ? (
                <><span className="animate-spin">⏳</span> Analyzing...</>
              ) : (
                <><span>✨</span> Get AI Advice</>
              )}
            </button>
          </div>
        </div>

        {/* Error state */}
        {adviceError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3 items-start">
            <span className="text-red-500 text-xl">⚠️</span>
            <div>
              <p className="text-red-700 font-medium text-sm">Could not load advice</p>
              <p className="text-red-600 text-sm mt-0.5">{adviceError}</p>
              {adviceError.includes('Groq') && (
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer"
                  className="text-indigo-600 text-sm underline mt-1 inline-block">
                  Get a free Groq API key →
                </a>
              )}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!advice && !loadingAdvice && !adviceError && (
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-10 text-center border border-indigo-100">
            <div className="text-6xl mb-4">🤖</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Ready to analyze your finances</h3>
            <p className="text-gray-500 text-sm max-w-sm mx-auto">
              Click "Get AI Advice" for a full analysis — health score, spending insights, and personalized recommendations with exact ₹ amounts.
            </p>
          </div>
        )}

        {/* Loading skeleton */}
        {loadingAdvice && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                <div className="h-3 bg-gray-100 rounded w-full mb-2" />
                <div className="h-3 bg-gray-100 rounded w-4/5" />
              </div>
            ))}
          </div>
        )}

        {/* Advice results */}
        {advice && (
          <div className="space-y-4">
            {/* Health Score Card */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-5">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none"
                      stroke={advice.healthScore >= 80 ? '#22c55e' : advice.healthScore >= 60 ? '#6366f1' : advice.healthScore >= 40 ? '#eab308' : '#ef4444'}
                      strokeWidth="3"
                      strokeDasharray={`${advice.healthScore} ${100 - advice.healthScore}`}
                      strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-lg font-bold ${scoreColor(advice.healthScore)}`}>{advice.healthScore}</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-800">Financial Health</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityBadge(advice.healthScore >= 60 ? 'low' : advice.healthScore >= 40 ? 'medium' : 'high')}`}>
                      {scoreLabel(advice.healthScore)}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">{advice.summary}</p>
                  {advice.savingsRate !== undefined && (
                    <p className="text-xs text-gray-400 mt-1">Savings rate: {advice.savingsRate}%</p>
                  )}
                </div>
              </div>
            </div>

            {/* Key Insights */}
            {advice.insights?.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>💡</span> Key Insights
                </h3>
                <ul className="space-y-2">
                  {advice.insights.map((insight: string, i: number) => (
                    <li key={i} className="flex gap-2 text-sm text-gray-600 leading-relaxed">
                      <span className="text-indigo-400 font-bold mt-0.5 flex-shrink-0">→</span>
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommendations */}
            {advice.recommendations?.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>🎯</span> Action Plan
                </h3>
                <div className="space-y-3">
                  {advice.recommendations.map((rec: any, i: number) => (
                    <div key={i} className={`rounded-lg p-4 ${priorityStyle(rec.priority)}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-gray-800">{rec.title}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium uppercase ${priorityBadge(rec.priority)}`}>
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{rec.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warning */}
            {advice.warning && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
                <span className="text-2xl">⚠️</span>
                <p className="text-amber-800 text-sm leading-relaxed">{advice.warning}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Chat Panel */}
      <div className="w-96 border-l border-gray-100 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">Chat with FinWise</h3>
            <p className="text-xs text-gray-400">Remembers your conversation</p>
          </div>
          <button onClick={clearChat} className="text-xs text-gray-400 hover:text-red-400 transition px-2 py-1 rounded hover:bg-red-50">
            Clear
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'ai' && (
                <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-sm mr-2 flex-shrink-0 mt-0.5">🤖</div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                  : 'bg-gray-100 text-gray-700 rounded-tl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex justify-start">
              <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-sm mr-2 flex-shrink-0">🤖</div>
              <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm text-gray-400 flex items-center gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce" style={{ animationDelay: '0.1s' }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>●</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggested questions */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2">
            <p className="text-xs text-gray-400 mb-2">Try asking:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full hover:bg-indigo-100 transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          className="p-3 border-t border-gray-100 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your finances..."
            disabled={chatLoading}
            className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={chatLoading || !input.trim()}
            className="bg-indigo-600 text-white w-9 h-9 rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 transition text-lg"
          >
            ↑
          </button>
        </form>
      </div>
    </div>
  );
}

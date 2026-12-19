/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Receipt, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { FinancialTransaction, PastExpenseItem, TransactionCategory } from '../types/finance';
import { formatINR } from '../utils/financeCalculations';
import { getCurrentClock } from '../utils/dateTime';

interface ExpenseHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: PastExpenseItem[];
  transactions?: FinancialTransaction[];
  totalSpent: number;
  currency?: string;
  timezone?: string;
  onAddTransaction?: (tx: FinancialTransaction) => Promise<void> | void;
  onDeleteTransaction?: (txId: string) => Promise<void> | void;
}

export const ExpenseHistoryModal: React.FC<ExpenseHistoryModalProps> = ({
  isOpen,
  onClose,
  expenses,
  transactions = [],
  totalSpent,
  currency = 'INR',
  timezone,
  onAddTransaction,
  onDeleteTransaction,
}) => {
  const clock = getCurrentClock(timezone);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('wants');
  const [date, setDate] = useState(clock.isoDate);
  const [notes, setNotes] = useState('');
  const [justLogged, setJustLogged] = useState(false);

  if (!isOpen) return null;

  const actualExpenseTxs = transactions
    .filter((tx) => tx.type === 'actual_expense' && tx.status === 'completed')
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount);
    if (!name.trim() || !parsedAmount || parsedAmount <= 0 || !onAddTransaction) return;

    const newTx: FinancialTransaction = {
      id: `tx-exp-${Date.now()}`,
      name: name.trim(),
      amount: parsedAmount,
      currency,
      category,
      type: 'actual_expense',
      status: 'completed',
      date: date || clock.isoDate,
      isPaid: true,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    await onAddTransaction(newTx);
    setName('');
    setAmount('');
    setNotes('');
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-xs">
      <div
        className="bg-white rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-[#E8E3DA] space-y-4 max-h-[90vh] flex flex-col animate-slideUp"
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-expense-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE2] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#133226] text-[#D4F478] flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 id="log-expense-title" className="text-base font-bold text-[#1C2B22]">
                Log Expense &amp; Spending Ledger
              </h3>
              <p className="text-xs text-[#5E7166]">
                Total spent this cycle:{' '}
                <strong className="text-[#133226] tabular-nums">{formatINR(totalSpent)}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-[#F2EDE4] flex items-center justify-center text-[#5E7166] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Add Expense Form */}
        {onAddTransaction && (
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3 shrink-0"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#133226] flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                Add Expense
              </span>
              {justLogged && (
                <span className="text-[11px] font-semibold text-[#20703B] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Recorded!
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#5E7166] mb-1">
                  What did you spend on? *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Lunch, Groceries, Metro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#D5CFC3] bg-white text-[#1C2B22] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E7166] mb-1">
                  Amount ({currency === 'INR' ? '₹' : currency}) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#D5CFC3] bg-white text-[#1C2B22] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E7166] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#D5CFC3] bg-white text-[#1C2B22] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                >
                  <option value="needs">Needs &amp; Essentials</option>
                  <option value="wants">Wants &amp; Discretionary</option>
                  <option value="debt">Debt Repayment</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E7166] mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#D5CFC3] bg-white text-[#1C2B22] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                placeholder="Optional note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#D5CFC3] bg-white text-[#1C2B22] focus:outline-none focus:ring-2 focus:ring-[#133226]"
              />
              <button
                type="submit"
                disabled={!name.trim() || !amount || Number(amount) <= 0}
                className="px-4 py-2 text-xs font-bold bg-[#133226] text-[#D4F478] rounded-xl hover:bg-[#1C4233] disabled:opacity-50 transition-colors shrink-0"
              >
                + Record Expense
              </button>
            </div>
          </form>
        )}

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#F0EBE2] pr-1 min-h-0">
          {actualExpenseTxs.map((tx) => (
            <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-[#1C2B22] truncate">
                    {tx.name}
                  </span>
                  {tx.category === 'needs' && (
                    <span className="text-[10px] font-bold text-[#133226] bg-[#E1F7C5] px-1.5 py-0.5 rounded">
                      Essential
                    </span>
                  )}
                  <span className="text-[10px] font-medium text-[#5E7166] bg-[#F2EDE4] px-1.5 py-0.5 rounded">
                    Live
                  </span>
                </div>
                <div className="text-xs text-[#5E7166]">
                  <span>{tx.date}</span>
                  <span className="mx-1.5">·</span>
                  <span className="capitalize">{tx.customCategory || tx.category}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold tabular-nums text-[#1C2B22]">
                  {formatINR(tx.amount)}
                </span>
                {onDeleteTransaction && (
                  <button
                    onClick={() => onDeleteTransaction(tx.id)}
                    className="p-1.5 rounded-lg text-[#8B9B90] hover:text-[#C2410C] hover:bg-[#FEE5D8]/60 transition-colors"
                    title="Delete expense"
                    aria-label={`Delete ${tx.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {expenses.map((item) => (
            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-[#1C2B22] truncate">
                    {item.name}
                  </span>
                  {item.essential && (
                    <span className="text-[10px] font-bold text-[#133226] bg-[#E1F7C5] px-1.5 py-0.5 rounded">
                      Essential
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#5E7166]">
                  <span>{item.date || `Day ${item.day}`}</span>
                  <span className="mx-1.5">·</span>
                  <span className="capitalize">{item.category}</span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-sm font-bold tabular-nums text-[#1C2B22]">
                  {formatINR(item.amount)}
                </span>
              </div>
            </div>
          ))}

          {actualExpenseTxs.length === 0 && expenses.length === 0 && (
            <div className="py-8 text-center text-xs text-[#5E7166]">
              No expenses recorded yet. Use the form above to log your first expense.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#F0EBE2] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold bg-[#133226] text-white rounded-xl hover:bg-[#1C4233] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

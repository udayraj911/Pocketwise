/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PiggyBank, ArrowUpRight, ShieldCheck, Plus, Pencil, Trash2, X } from 'lucide-react';
import { BudgetData, CalculatedPlan, SavingsGoal } from '../types/finance';
import { formatINR } from '../utils/financeCalculations';

interface SavingsGoalCardProps {
  budget: BudgetData;
  currentPlan: CalculatedPlan;
  simulatedPlan: CalculatedPlan;
  isSimulating: boolean;
  onAddSavingsDeposit: (amount: number, goalId?: string) => void;
  onSaveGoals: (goals: SavingsGoal[]) => void;
}

export function getEffectiveSavingsGoals(budget: BudgetData): SavingsGoal[] {
  if (budget.savingsGoals && budget.savingsGoals.length > 0) {
    return budget.savingsGoals;
  }
  if (budget.savingsGoalTarget > 0 || budget.savingsGoalCurrent > 0) {
    return [
      {
        id: 'goal-default',
        name: 'Rainy-Day Savings',
        target: budget.savingsGoalTarget,
        current: budget.savingsGoalCurrent,
        note: 'Cycle cushion target',
      },
    ];
  }
  return [];
}

export const SavingsGoalCard: React.FC<SavingsGoalCardProps> = ({
  budget,
  currentPlan,
  simulatedPlan,
  isSimulating,
  onAddSavingsDeposit,
  onSaveGoals,
}) => {
  const goals = getEffectiveSavingsGoals(budget);
  const activePlan = isSimulating ? simulatedPlan : currentPlan;
  const isAchievable = activePlan.savingsAchievable;

  // Deposit popover state
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState<number>(250);

  // Add / Edit modal state
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState<number>(2000);
  const [goalCurrent, setGoalCurrent] = useState<number>(0);
  const [goalNote, setGoalNote] = useState('');

  // Inline delete confirmation
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const totalTarget = goals.reduce((sum, g) => sum + Math.max(0, g.target), 0);
  const totalCurrent = goals.reduce((sum, g) => sum + Math.max(0, g.current), 0);
  const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalCurrent / totalTarget) * 100)) : 0;

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTarget(2000);
    setGoalCurrent(0);
    setGoalNote('');
    setShowGoalModal(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(goal.target);
    setGoalCurrent(goal.current);
    setGoalNote(goal.note || '');
    setShowGoalModal(true);
  };

  const handleSaveGoalForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim() || goalTarget <= 0) return;

    const cleanCurrent = Math.max(0, Math.min(goalCurrent, goalTarget * 10));
    const cleanTarget = Math.max(1, goalTarget);

    if (editingGoal) {
      const updated = goals.map((g) =>
        g.id === editingGoal.id
          ? {
              ...g,
              name: goalName.trim(),
              target: cleanTarget,
              current: cleanCurrent,
              note: goalNote.trim() || undefined,
            }
          : g
      );
      onSaveGoals(updated);
    } else {
      const newGoal: SavingsGoal = {
        id: `goal-${Date.now()}`,
        name: goalName.trim(),
        target: cleanTarget,
        current: cleanCurrent,
        note: goalNote.trim() || undefined,
      };
      onSaveGoals([...goals, newGoal]);
    }

    setShowGoalModal(false);
    setEditingGoal(null);
  };

  const handleDeleteGoal = (goalId: string) => {
    onSaveGoals(goals.filter((g) => g.id !== goalId));
    setPendingDeleteId(null);
  };

  return (
    <div className="space-y-4">
      {/* Portfolio Summary Bar */}
      <div className="bg-white border border-[#E8E3DA] rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#1E5225] flex items-center justify-center shrink-0">
            <PiggyBank className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#1C2B22]">
                {goals.length} Active {goals.length === 1 ? 'Goal' : 'Goals'}
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                  isAchievable
                    ? 'bg-[#E1F7C5] text-[#1E5225]'
                    : activePlan.bufferDipped
                    ? 'bg-[#FEE5D8] text-[#9A3412]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {isAchievable
                  ? 'On Track'
                  : activePlan.bufferDipped
                  ? 'Paused for Buffer'
                  : 'Margin Tight'}
              </span>
            </div>
            <p className="text-xs text-[#5E7166] tabular-nums mt-0.5">
              {formatINR(totalCurrent)} saved of {formatINR(totalTarget)} total ({totalPct}%)
            </p>
          </div>
        </div>

        <button
          onClick={openAddGoal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#133226] text-[#D4F478] hover:bg-[#1C4233] text-xs font-bold transition-colors shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Multi-Goal Grid */}
      {goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const safeTarget = Math.max(0, goal.target);
            const safeCurrent = Math.max(0, goal.current);
            const needed = Math.max(0, safeTarget - safeCurrent);
            const progressPct = safeTarget > 0 ? Math.min(100, Math.round((safeCurrent / safeTarget) * 100)) : 0;
            const isComplete = safeTarget > 0 && safeCurrent >= safeTarget;
            const isDepositing = depositGoalId === goal.id;
            const isConfirmingDelete = pendingDeleteId === goal.id;
            const dailyNeeded =
              activePlan.daysRemaining > 0 ? Math.ceil(needed / activePlan.daysRemaining) : needed;

            return (
              <div
                key={goal.id}
                className="bg-white border border-[#E8E3DA] rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Title & Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#1C2B22] truncate">{goal.name}</h3>
                      <p className="text-xs text-[#5E7166]">
                        Target: {formatINR(safeTarget)}
                        {goal.note ? ` · ${goal.note}` : ''}
                      </p>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleDeleteGoal(goal.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#DC2626] text-white text-[11px] font-bold hover:bg-[#B91C1C]"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2.5 py-1 rounded-lg bg-[#F2EDE4] text-[#1C2B22] text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditGoal(goal)}
                          className="p-1.5 rounded-lg text-[#5E7166] hover:text-[#133226] hover:bg-[#F2EDE4] transition-colors"
                          title="Edit goal"
                          aria-label={`Edit ${goal.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setPendingDeleteId(goal.id)}
                          className="p-1.5 rounded-lg text-[#8B9B90] hover:text-[#C2410C] hover:bg-[#FEE5D8]/60 transition-colors"
                          title="Delete goal"
                          aria-label={`Delete ${goal.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Current Saved vs Target Display */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-2xl sm:text-3xl font-extrabold tabular-nums text-[#1C2B22]">
                        {formatINR(safeCurrent)}
                      </span>
                      <span className="text-xs font-semibold text-[#5E7166] shrink-0">
                        {progressPct}% of {formatINR(safeTarget)}
                      </span>
                    </div>

                    <div className="w-full h-3 rounded-full bg-[#EAE5DC] overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isComplete
                            ? 'bg-[#20703B]'
                            : isAchievable
                            ? 'bg-[#133226]'
                            : 'bg-[#B45309]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#5E7166] gap-2 flex-wrap">
                      <span>
                        {isComplete ? 'Goal reached!' : `${formatINR(needed)} remaining`}
                      </span>
                      <span className="font-medium text-[#133226]">
                        {isComplete
                          ? 'Completed'
                          : isAchievable
                          ? `~${formatINR(dailyNeeded)}/day needed`
                          : 'Prioritize essentials'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Deposit Action */}
                <div className="pt-3 border-t border-[#F0EBE2]">
                  {!isDepositing ? (
                    <button
                      onClick={() => {
                        setDepositGoalId(goal.id);
                        setDepositAmount(Math.min(250, Math.max(100, needed || 250)));
                      }}
                      disabled={activePlan.flexibleSpendingPool < 50 || isComplete}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        activePlan.flexibleSpendingPool >= 50 && !isComplete
                          ? 'bg-[#F2EDE4] hover:bg-[#E5DFD4] text-[#1C2B22]'
                          : 'bg-[#F7F5F0] text-[#8B9B90] cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>
                        {isComplete
                          ? 'Goal Funded'
                          : activePlan.flexibleSpendingPool < 50
                          ? 'Flexible pool too low'
                          : 'Transfer from flexible pool'}
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-2.5 bg-[#F2EDE4] p-3 rounded-xl">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1C2B22]">Deposit to {goal.name}</span>
                        <button
                          onClick={() => setDepositGoalId(null)}
                          className="text-[11px] text-[#5E7166] hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="flex gap-1.5">
                        {[100, 250, 500].map((amt) => (
                          <button
                            key={amt}
                            onClick={() => setDepositAmount(amt)}
                            className={`flex-1 py-1 text-xs font-semibold rounded-lg ${
                              depositAmount === amt
                                ? 'bg-[#133226] text-[#D4F478]'
                                : 'bg-white text-[#1C2B22] border border-[#DDD7CD]'
                            }`}
                          >
                            ₹{amt}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value)))}
                          className="w-24 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#DDD7CD] rounded-lg tabular-nums"
                          aria-label="Custom deposit amount"
                        />
                        <button
                          onClick={() => {
                            if (depositAmount > 0 && depositAmount <= activePlan.flexibleSpendingPool) {
                              onAddSavingsDeposit(depositAmount, goal.id);
                              setDepositGoalId(null);
                            }
                          }}
                          disabled={depositAmount <= 0 || depositAmount > activePlan.flexibleSpendingPool}
                          className="flex-1 py-1.5 bg-[#133226] text-[#D4F478] rounded-lg text-xs font-bold hover:bg-[#1C4233] disabled:opacity-50 transition-colors"
                        >
                          Deposit {formatINR(depositAmount)}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E8E3DA] rounded-3xl p-8 text-center space-y-2">
          <PiggyBank className="w-8 h-8 text-[#8B9B90] mx-auto" />
          <p className="text-sm font-bold text-[#1C2B22]">No savings goals yet</p>
          <p className="text-xs text-[#5E7166]">
            Create a goal for your emergency cushion, upcoming travel, or a big purchase.
          </p>
        </div>
      )}

      {/* Safety Note */}
      <div className="text-xs text-[#4A5D50] bg-white p-3.5 rounded-2xl border border-[#E8E3DA] flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[#133226] shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed text-[#5E7166]">
          {isAchievable
            ? `Your flexible pool (${formatINR(activePlan.flexibleSpendingPool)}) supports your active savings plan while preserving ${formatINR(activePlan.safeDailySpend)}/day for daily expenses.`
            : activePlan.bufferDipped
            ? `Your simulated expense dips into your ${formatINR(activePlan.emergencyBuffer)} emergency buffer. Pocketwise prioritizes essential bills and safety reserves over new deposits.`
            : 'Margin is tight after essential commitments and subscriptions. Consider scaling deposits or adjusting goal timelines.'}
        </p>
      </div>

      {/* Add / Edit Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-xl border border-[#E8E3DA] space-y-4 animate-slideUp">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold text-[#1C2B22]">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </h4>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="w-8 h-8 rounded-xl hover:bg-[#F2EDE4] flex items-center justify-center text-[#5E7166]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGoalForm} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                  Goal Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rainy-Day Cushion, Laptop, Trip"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Target Amount (INR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#133226]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Already Saved (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#133226]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 30-day cushion or semester target"
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#5E7166] hover:bg-[#F2EDE4] rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-[#133226] text-[#D4F478] rounded-xl hover:bg-[#1C4233] transition-colors"
                >
                  {editingGoal ? 'Save Changes' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

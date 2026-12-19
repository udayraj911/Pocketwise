/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Home,
  Phone,
  Music,
  Wifi,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { CommitmentItem, Frequency } from '../types/finance';
import { formatINR } from '../utils/financeCalculations';

interface CommitmentsListProps {
  commitments: CommitmentItem[];
  currentDay: number;
  totalDays: number;
  onTogglePauseSubscription: (id: string) => void;
  onMarkPaid: (id: string) => void;
  onAddCommitment: (commitment: CommitmentItem) => void;
  onUpdateCommitment: (commitment: CommitmentItem) => void;
  onDeleteCommitment: (id: string) => void;
}

export const CommitmentsList: React.FC<CommitmentsListProps> = ({
  commitments,
  currentDay,
  totalDays,
  onTogglePauseSubscription,
  onMarkPaid,
  onAddCommitment,
  onUpdateCommitment,
  onDeleteCommitment,
}) => {
  const safeTotalDays = Math.max(1, totalDays || 30);
  const [filter, setFilter] = useState<'all' | 'essential' | 'subscription'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<CommitmentItem | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Modal form fields
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState<number>(300);
  const [dueDateDay, setDueDateDay] = useState<number>(Math.min(15, safeTotalDays));
  const [category, setCategory] = useState<'essential' | 'subscription'>('essential');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [note, setNote] = useState('');

  const filtered = commitments.filter((item) => {
    if (filter === 'essential') return item.category === 'essential';
    if (filter === 'subscription') return item.category === 'subscription';
    return true;
  });

  const openAddModal = () => {
    setEditingItem(null);
    setTitle('');
    setAmount(300);
    setDueDateDay(Math.min(Math.max(1, currentDay + 3), safeTotalDays));
    setCategory('essential');
    setFrequency('monthly');
    setNote('');
    setShowModal(true);
  };

  const openEditModal = (item: CommitmentItem) => {
    setEditingItem(item);
    setTitle(item.name);
    setAmount(item.amount);
    setDueDateDay(Math.min(Math.max(1, item.dueDateDay || 1), safeTotalDays));
    setCategory(item.category === 'subscription' ? 'subscription' : 'essential');
    setFrequency(item.frequency || (item.category === 'subscription' ? 'weekly' : 'monthly'));
    setNote(item.note || '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) return;

    const clampedDay = Math.min(Math.max(1, Math.round(dueDateDay)), safeTotalDays);

    if (editingItem) {
      onUpdateCommitment({
        ...editingItem,
        name: title.trim(),
        category,
        amount,
        dueDateDay: clampedDay,
        frequency,
        note: note.trim() || undefined,
      });
    } else {
      const newItem: CommitmentItem = {
        id: `com-custom-${Date.now()}`,
        name: title.trim(),
        category,
        amount,
        dueDateDay: clampedDay,
        isPaid: false,
        frequency,
        note: note.trim() || undefined,
      };
      onAddCommitment(newItem);
    }

    setShowModal(false);
    setEditingItem(null);
  };

  const getIcon = (type?: string) => {
    switch (type) {
      case 'home':
        return <Home className="w-4 h-4 text-[#133226]" />;
      case 'phone':
        return <Phone className="w-4 h-4 text-[#133226]" />;
      case 'music':
        return <Music className="w-4 h-4 text-[#133226]" />;
      case 'wifi':
        return <Wifi className="w-4 h-4 text-[#133226]" />;
      default:
        return <ShieldCheck className="w-4 h-4 text-[#133226]" />;
    }
  };

  return (
    <div className="bg-white border border-[#E8E3DA] rounded-3xl p-5 sm:p-7 shadow-sm">
      {/* Header and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0EBE2]">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#1C2B22]">
            Commitments &amp; Subscriptions
          </h3>
          <p className="text-xs text-[#5E7166] mt-0.5">
            Track, edit, pause, settle, or remove fixed bills and recurring subscriptions.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#F2EDE4] p-1 rounded-xl text-xs font-semibold">
            {(['all', 'essential', 'subscription'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                  filter === tab
                    ? 'bg-[#133226] text-[#D4F478]'
                    : 'text-[#5E7166] hover:text-[#1C2B22]'
                }`}
              >
                {tab === 'all' ? 'All' : tab === 'essential' ? 'Bills' : 'Subs'}
              </button>
            ))}
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#133226] text-[#D4F478] hover:bg-[#1C4233] text-xs font-bold transition-colors shrink-0"
            title="Add commitment or subscription"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Commitments List Rows */}
      <div className="divide-y divide-[#F0EBE2] mt-2">
        {filtered.map((item) => {
          const isDueSoon = !item.isPaid && item.dueDateDay > currentDay && item.dueDateDay <= currentDay + 5;
          const isPastDue = !item.isPaid && !item.isPaused && item.dueDateDay < currentDay;
          const isConfirmingDelete = pendingDeleteId === item.id;

          return (
            <div
              key={item.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F5]/60 transition-colors px-2 rounded-xl"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F2EDE4] flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(item.iconType)}
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-sm font-bold text-[#1C2B22] ${item.isPaused ? 'line-through opacity-60' : ''}`}>
                      {item.name}
                    </span>

                    <span className="text-xs text-[#5E7166]">
                      {item.category === 'essential' ? 'Essential Living' : 'Recurring Subscription'}
                    </span>

                    {item.isPaid && (
                      <span className="text-xs text-[#20703B] font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Paid
                      </span>
                    )}

                    {item.isPaused && (
                      <span className="text-[11px] text-[#9A3412] bg-[#FEE5D8] px-1.5 py-0.5 rounded font-semibold">
                        Paused
                      </span>
                    )}

                    {isDueSoon && !item.isPaused && (
                      <span className="text-xs text-[#C2410C] font-semibold">
                        Due in {item.dueDateDay - currentDay}d
                      </span>
                    )}

                    {isPastDue && (
                      <span className="text-xs text-[#B91C1C] font-semibold">
                        Past due (Day {item.dueDateDay})
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#5E7166]">
                    {item.note || `Due on Day ${item.dueDateDay} of ${safeTotalDays}`}
                    {item.frequency === 'weekly' && ` · ${item.isPaused ? 'Paused' : 'Billed weekly'}`}
                    {item.frequency === 'once' && ' · One-time'}
                  </p>
                </div>
              </div>

              {/* Amount and Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 flex-wrap">
                <div className="text-left sm:text-right mr-1">
                  <div className="text-base font-extrabold tabular-nums text-[#1C2B22]">
                    {formatINR(item.amount)}
                    {item.frequency === 'weekly' && (
                      <span className="text-xs font-normal text-[#5E7166]">/wk</span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#8B9B90]">
                    {item.isPaid ? 'Settled this cycle' : `Due Day ${item.dueDateDay}`}
                  </span>
                </div>

                {isConfirmingDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onDeleteCommitment(item.id);
                        setPendingDeleteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setPendingDeleteId(null)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F2EDE4] text-[#1C2B22] hover:bg-[#E5DFD4] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {item.category === 'subscription' ? (
                      <button
                        onClick={() => onTogglePauseSubscription(item.id)}
                        className="p-2 rounded-lg text-xs font-semibold border border-[#E0DAD0] hover:bg-[#F2EDE4] text-[#133226] transition-colors"
                        title={item.isPaused ? 'Resume subscription' : 'Pause subscription'}
                        aria-label={item.isPaused ? `Resume ${item.name}` : `Pause ${item.name}`}
                      >
                        {item.isPaused ? <PlayCircle className="w-4 h-4" /> : <PauseCircle className="w-4 h-4" />}
                      </button>
                    ) : !item.isPaid ? (
                      <button
                        onClick={() => onMarkPaid(item.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F2EDE4] hover:bg-[#E5DFD4] text-[#133226] transition-colors"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-xs text-[#20703B] font-medium px-1.5">Settled</span>
                    )}

                    <button
                      onClick={() => openEditModal(item)}
                      className="p-2 rounded-lg text-[#5E7166] hover:text-[#133226] hover:bg-[#F2EDE4] transition-colors"
                      title="Edit commitment"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setPendingDeleteId(item.id)}
                      className="p-2 rounded-lg text-[#8B9B90] hover:text-[#C2410C] hover:bg-[#FEE5D8]/60 transition-colors"
                      title="Delete commitment"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#1C2B22]">No commitments or subscriptions</p>
            <p className="text-xs text-[#5E7166]">
              Click &ldquo;Add&rdquo; to track recurring rent, bills, or subscriptions.
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit Commitment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-xl border border-[#E8E3DA] space-y-4 animate-slideUp">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold text-[#1C2B22]">
                {editingItem ? 'Edit Commitment' : 'Add New Commitment'}
              </h4>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl hover:bg-[#F2EDE4] flex items-center justify-center text-[#5E7166]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                  Name / Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hostel Rent, Wi-Fi, Music Plan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Amount (INR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Due Day (1–{safeTotalDays})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={safeTotalDays}
                    required
                    value={dueDateDay}
                    onChange={(e) => setDueDateDay(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Classification
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('essential');
                        if (frequency === 'weekly') setFrequency('monthly');
                      }}
                      className={`py-2 text-xs font-semibold rounded-xl border transition-colors ${
                        category === 'essential'
                          ? 'bg-[#133226] text-white border-[#133226]'
                          : 'bg-white text-[#5E7166] border-[#DDD7CD]'
                      }`}
                    >
                      Essential
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('subscription');
                        setFrequency('weekly');
                      }}
                      className={`py-2 text-xs font-semibold rounded-xl border transition-colors ${
                        category === 'subscription'
                          ? 'bg-[#133226] text-white border-[#133226]'
                          : 'bg-white text-[#5E7166] border-[#DDD7CD]'
                      }`}
                    >
                      Subscription
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as Frequency)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DDD7CD] bg-white text-[#1C2B22] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="once">One-time</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5E7166] mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional reminder or billing note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#DDD7CD] focus:outline-none focus:ring-2 focus:ring-[#133226]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#5E7166] hover:bg-[#F2EDE4] rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-[#133226] text-[#D4F478] rounded-xl hover:bg-[#1C4233] transition-colors"
                >
                  {editingItem ? 'Save Changes' : 'Save Commitment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

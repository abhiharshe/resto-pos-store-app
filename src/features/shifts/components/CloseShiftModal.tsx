import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { shiftLabel, useCloseShift, type Shift } from '../api/shiftsApi';

const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1];
const inputClass = 'w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold text-neutral-900 dark:text-white focus:border-indigo-500';

const CloseShiftModal: React.FC<{
    shift: Shift;
    onClose: () => void;
    onClosed?: (shift: Shift) => void;
    currency?: string;
}> = ({ shift, onClose, onClosed, currency = '₹' }) => {
    const closeShift = useCloseShift();
    const [counts, setCounts] = useState<Record<number, string>>({});
    const [manualTotal, setManualTotal] = useState('');
    const [notes, setNotes] = useState('');

    const denomTotal = DENOMINATIONS.reduce((sum, d) => {
        const qty = parseInt(counts[d] || '0', 10);
        return sum + (Number.isFinite(qty) && qty > 0 ? qty * d : 0);
    }, 0);

    const counted = manualTotal.trim() !== '' ? parseFloat(manualTotal) : denomTotal;
    const expected = shift.totals?.expected_cash ?? shift.expected_cash ?? shift.opening_float;
    const variance = Math.round((counted - expected) * 100) / 100;
    const valid = !Number.isNaN(counted) && counted >= 0;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!valid) return;
        try {
            const closed = await closeShift.mutateAsync({
                shiftId: shift.id,
                counted_cash: counted,
                notes: notes.trim() || undefined,
            });
            toast.success('Shift closed');
            onClosed?.(closed);
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not close shift'));
        }
    };

    return (
        <Modal isOpen onClose={onClose} title={`Close shift · ${shiftLabel(shift)}`} size="md">
            <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                        <p className="text-[10px] font-semibold uppercase text-zinc-400">Expected</p>
                        <p className="text-sm font-black text-neutral-900 dark:text-white">{currency}{expected.toFixed(2)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                        <p className="text-[10px] font-semibold uppercase text-zinc-400">Counted</p>
                        <p className="text-sm font-black text-neutral-900 dark:text-white">{currency}{(valid ? counted : 0).toFixed(2)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                        <p className="text-[10px] font-semibold uppercase text-zinc-400">Variance</p>
                        <p className={`text-sm font-black ${variance === 0 ? 'text-emerald-600' : variance > 0 ? 'text-indigo-600' : 'text-red-500'}`}>
                            {variance >= 0 ? '+' : ''}{currency}{(valid ? variance : 0).toFixed(2)}
                        </p>
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase text-zinc-400 mb-2">Denomination count</p>
                    <div className="grid grid-cols-3 gap-2">
                        {DENOMINATIONS.map((d) => (
                            <label key={d} className="flex items-center gap-2 text-sm">
                                <span className="w-12 text-right font-semibold text-zinc-500">{currency}{d}</span>
                                <input
                                    type="number"
                                    min={0}
                                    step={1}
                                    value={counts[d] ?? ''}
                                    onChange={(e) => {
                                        setManualTotal('');
                                        setCounts((prev) => ({ ...prev, [d]: e.target.value }));
                                    }}
                                    placeholder="0"
                                    className="w-full px-2 py-1.5 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-lg text-sm font-semibold text-neutral-900 dark:text-white"
                                />
                            </label>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-xs font-semibold uppercase text-zinc-400 block mb-1">Or enter counted total directly</label>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={manualTotal}
                        onChange={(e) => setManualTotal(e.target.value)}
                        placeholder={denomTotal.toFixed(2)}
                        aria-label="Counted cash"
                        className={inputClass}
                    />
                </div>

                <input
                    type="text"
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Closing notes (optional)"
                    aria-label="Notes"
                    className={inputClass}
                />

                <Button type="submit" className="w-full" disabled={!valid} isLoading={closeShift.isPending}>
                    Close Shift & Record {currency}{(valid ? counted : 0).toFixed(2)}
                </Button>
            </form>
        </Modal>
    );
};

export default CloseShiftModal;

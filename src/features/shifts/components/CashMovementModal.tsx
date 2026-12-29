import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { shiftLabel, useAddCashMovement, type CashMovementType, type Shift } from '../api/shiftsApi';

const inputClass = 'w-full px-3 py-2.5 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold text-neutral-900 dark:text-white focus:border-indigo-500';

const CashMovementModal: React.FC<{
    shift: Shift;
    initialType?: CashMovementType;
    onClose: () => void;
    currency?: string;
}> = ({ shift, initialType = 'PAY_IN', onClose, currency = '₹' }) => {
    const addMovement = useAddCashMovement();
    const [type, setType] = useState<CashMovementType>(initialType);
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');

    const value = parseFloat(amount);
    const valid = !Number.isNaN(value) && value >= 0.01 && !!reason.trim();

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!valid) return;
        try {
            await addMovement.mutateAsync({ shiftId: shift.id, type, amount: value, reason: reason.trim() });
            toast.success(type === 'PAY_IN' ? 'Pay-in recorded' : 'Pay-out recorded');
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not record cash movement'));
        }
    };

    return (
        <Modal isOpen onClose={onClose} title={`Cash movement · ${shiftLabel(shift)}`} size="sm">
            <form onSubmit={submit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => setType('PAY_IN')}
                        className={`py-2 rounded-xl text-sm font-semibold border transition ${type === 'PAY_IN'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-zinc-200 dark:border-mauve-800 text-zinc-600 dark:text-zinc-300'}`}
                    >
                        Pay In (+)
                    </button>
                    <button
                        type="button"
                        onClick={() => setType('PAY_OUT')}
                        className={`py-2 rounded-xl text-sm font-semibold border transition ${type === 'PAY_OUT'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'border-zinc-200 dark:border-mauve-800 text-zinc-600 dark:text-zinc-300'}`}
                    >
                        Pay Out (−)
                    </button>
                </div>
                <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Amount (${currency})`}
                    aria-label="Amount"
                    className={inputClass}
                />
                <input
                    type="text"
                    maxLength={500}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason (required)"
                    aria-label="Reason"
                    className={inputClass}
                />
                <Button type="submit" className="w-full" disabled={!valid} isLoading={addMovement.isPending}>
                    Save {type === 'PAY_IN' ? 'Pay In' : 'Pay Out'}
                </Button>
            </form>
        </Modal>
    );
};

export default CashMovementModal;

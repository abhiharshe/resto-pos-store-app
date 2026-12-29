import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { useAddPayments, type Order, type PaymentCreate } from '../api/ordersApi';
import { tendersTotal } from '../utils/payments';
import TenderEntry from './TenderEntry';
import { shiftLabel, useShiftStatus } from '../../shifts/api/shiftsApi';

interface TakePaymentModalProps {
    order: Order;
    isOpen: boolean;
    onClose: () => void;
    onPaid?: (order: Order) => void;
    currency?: string;
}

/** Settle what a placed order still owes, in one or more tenders. */
const TakePaymentModal: React.FC<TakePaymentModalProps> = ({ order, isOpen, onClose, onPaid, currency = '₹' }) => {
    const addPayments = useAddPayments();
    const { data: shiftStatus } = useShiftStatus(isOpen ? order.store_id : '');
    const openShifts = shiftStatus?.open_shifts ?? [];
    const [selectedShiftId, setSelectedShiftId] = useState('');
    const effectiveShiftId = openShifts.length === 1 ? openShifts[0].id : (selectedShiftId || undefined);
    const needsShiftPick = openShifts.length > 1 && !effectiveShiftId;
    const shiftBlocked = !!shiftStatus?.require_open_shift && openShifts.length === 0;
    const [tenders, setTenders] = useState<PaymentCreate[]>([]);
    const [pending, setPending] = useState<PaymentCreate | null>(null);

    const balance = order.balance_due ?? order.total_amount;
    const toSend = pending ? [...tenders, pending] : tenders;

    const close = () => {
        setTenders([]);
        setPending(null);
        setSelectedShiftId('');
        onClose();
    };

    const submit = async () => {
        if (toSend.length === 0) return;
        try {
            const updated = await addPayments.mutateAsync({ id: order.id, payments: toSend, shift_id: effectiveShiftId });
            toast.success(updated.payment_status === 'PAID' ? 'Paid in full' : 'Payment recorded');
            onPaid?.(updated);
            close();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not record the payment'));
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={close} title={`Take payment · ${order.order_number ?? ''}`} size="md">
            <div className="space-y-4">
                <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">Total</span>
                    <span className="font-semibold">{currency}{order.total_amount.toFixed(2)}</span>
                </div>
                {!!order.amount_paid && (
                    <div className="flex justify-between text-sm">
                        <span className="text-zinc-500">Already paid</span>
                        <span className="font-semibold">{currency}{order.amount_paid.toFixed(2)}</span>
                    </div>
                )}
                {shiftBlocked && (
                    <div className="p-2.5 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 text-xs font-semibold text-red-700 dark:text-red-300">
                        Open a shift before taking payment.
                    </div>
                )}
                {openShifts.length > 1 && (
                    <select
                        value={selectedShiftId}
                        onChange={(e) => setSelectedShiftId(e.target.value)}
                        aria-label="Shift"
                        className="w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl text-sm font-semibold text-neutral-900 dark:text-white"
                    >
                        <option value="">Choose shift…</option>
                        {openShifts.map((s) => <option key={s.id} value={s.id}>{shiftLabel(s)}</option>)}
                    </select>
                )}
                <TenderEntry
                    balance={balance}
                    tenders={tenders}
                    onChange={setTenders}
                    onPendingChange={setPending}
                    currency={currency}
                />
                <Button
                    className="w-full"
                    onClick={submit}
                    disabled={toSend.length === 0 || shiftBlocked || needsShiftPick}
                    isLoading={addPayments.isPending}
                    icon="ri-check-line"
                >
                    Record {currency}{tendersTotal(toSend).toFixed(2)}
                </Button>
            </div>
        </Modal>
    );
};

export default TakePaymentModal;

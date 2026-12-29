import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { PAYMENT_METHOD_LABELS, useRefundOrder, type Order, type PaymentMethod } from '../api/ordersApi';

interface RefundModalProps {
    order: Order;
    onClose: () => void;
    onRefunded?: (order: Order) => void;
    currency?: string;
}

const inputClass = 'w-full px-3 py-2.5 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold text-neutral-900 dark:text-white focus:border-indigo-500';

/** Give back some or all of what was paid. */
const RefundModal: React.FC<RefundModalProps> = ({ order, onClose, onRefunded, currency = '₹' }) => {
    const refund = useRefundOrder();
    const held = order.amount_paid ?? 0;
    const [method, setMethod] = useState<PaymentMethod>(order.payment_method as PaymentMethod);
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');
    const [reference, setReference] = useState('');

    const value = amount ? parseFloat(amount) : held;
    const isValid = value > 0 && value <= held + 0.005 && !!reason.trim();

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!isValid) return;
        try {
            const updated = await refund.mutateAsync({
                id: order.id, method, amount: value, reason: reason.trim(), reference: reference.trim() || undefined,
            });
            toast.success('Refund recorded');
            onRefunded?.(updated);
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not record the refund'));
        }
    };

    return (
        <Modal isOpen onClose={onClose} title={`Refund · ${order.order_number ?? ''}`} size="sm">
            <form onSubmit={submit} className="space-y-3">
                <p className="text-sm text-zinc-500">Up to {currency}{held.toFixed(2)} can be refunded.</p>
                <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className={inputClass} aria-label="Refund by">
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={held.toFixed(2)} className={inputClass} aria-label="Amount" />
                <input type="text" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" className={inputClass} aria-label="Reason" />
                {method !== 'CASH' && (
                    <input type="text" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Slip / UPI ref" className={inputClass} aria-label="Reference" />
                )}
                <Button type="submit" className="w-full" disabled={!isValid} isLoading={refund.isPending}>
                    Refund {currency}{(value > 0 ? value : 0).toFixed(2)}
                </Button>
            </form>
        </Modal>
    );
};

export default RefundModal;

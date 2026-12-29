import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { useAddPayments, type Order, type PaymentCreate } from '../api/ordersApi';
import { tendersTotal } from '../utils/payments';
import TenderEntry from './TenderEntry';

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
    const [tenders, setTenders] = useState<PaymentCreate[]>([]);
    const [pending, setPending] = useState<PaymentCreate | null>(null);

    const balance = order.balance_due ?? order.total_amount;
    const toSend = pending ? [...tenders, pending] : tenders;

    const close = () => {
        setTenders([]);
        setPending(null);
        onClose();
    };

    const submit = async () => {
        if (toSend.length === 0) return;
        try {
            const updated = await addPayments.mutateAsync({ id: order.id, payments: toSend });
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
                    disabled={toSend.length === 0}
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

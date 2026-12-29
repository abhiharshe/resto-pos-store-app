import React, { useId, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { useAppSelector } from '../../../app/hooks';
import { useHasPermission } from '../../../hooks/usePermission';
import { getApiErrorMessage } from '../../../utils/api';
import { Order, useUpdateOrderStatus } from '../api/ordersApi';

const ACTION_LABELS: Record<string, { label: string; icon: string }> = {
    PENDING: { label: 'Place order', icon: 'ri-send-plane-line' },
    CONFIRMED: { label: 'Confirm', icon: 'ri-check-line' },
    PREPARING: { label: 'Start preparing', icon: 'ri-fire-line' },
    READY: { label: 'Mark ready', icon: 'ri-restaurant-line' },
    OUT_FOR_DELIVERY: { label: 'Out for delivery', icon: 'ri-truck-line' },
    COMPLETED: { label: 'Complete', icon: 'ri-check-double-line' },
};

/**
 * Move an order forward or cancel it. The server decides which moves are valid
 * (order.allowed_statuses); this only offers those and collects a cancel reason.
 */
const OrderStatusActions: React.FC<{ order: Order }> = ({ order }) => {
    const updateStatus = useUpdateOrderStatus();
    const role = useAppSelector((state) => state.auth.user?.role);
    const canVoid = useHasPermission('orders:void');
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [pendingStatus, setPendingStatus] = useState<string | null>(null);
    const reasonId = useId();

    const allowed = order.allowed_statuses ?? [];
    const forward = allowed.filter((s) => s !== 'CANCELLED');
    const isDraft = order.status === 'DRAFT';
    // Cancelling a billed or paid order is a void and needs a manager
    const isVoid = !!order.invoice_number || order.payment_status === 'PAID' || !!order.payments?.length;
    const canCancel = allowed.includes('CANCELLED') && role !== 'KITCHEN';
    const cancelBlocked = isVoid && !canVoid;
    const reasonRequired = !isDraft;

    const move = async (status: string, cancelReason?: string) => {
        setPendingStatus(status);
        try {
            await updateStatus.mutateAsync({ id: order.id, status, cancelReason });
            toast.success(status === 'CANCELLED' ? 'Order cancelled' : `Order ${status.replace(/_/g, ' ').toLowerCase()}`);
            return true;
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not update the order'));
            return false;
        } finally {
            setPendingStatus(null);
        }
    };

    const confirmCancel = async () => {
        if (reasonRequired && !reason.trim()) return;
        if (await move('CANCELLED', reason.trim() || undefined)) {
            setIsCancelOpen(false);
            setReason('');
        }
    };

    if (order.status === 'CANCELLED') {
        return (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 text-sm">
                <p className="font-semibold text-red-700 dark:text-red-300">Cancelled</p>
                {order.cancel_reason && (
                    <p className="mt-1 text-red-700/90 dark:text-red-300/90">Reason: {order.cancel_reason}</p>
                )}
            </div>
        );
    }

    if (forward.length === 0 && !canCancel) return null;

    return (
        <div className="space-y-3">
            {forward.length > 0 && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Move order to">
                    {forward.map((status, index) => {
                        const action = ACTION_LABELS[status] ?? { label: status, icon: 'ri-arrow-right-line' };
                        return (
                            <Button
                                key={status}
                                size="sm"
                                // The immediate next step is the main action; skipping ahead is secondary
                                variant={index === 0 ? 'primary' : 'outline'}
                                icon={action.icon}
                                isLoading={pendingStatus === status}
                                disabled={updateStatus.isPending}
                                onClick={() => move(status)}
                            >
                                {action.label}
                            </Button>
                        );
                    })}
                </div>
            )}

            {canCancel && (
                <div>
                    <Button
                        size="sm"
                        styleType="outline"
                        variant="danger"
                        icon="ri-close-circle-line"
                        disabled={updateStatus.isPending || cancelBlocked}
                        onClick={() => setIsCancelOpen(true)}
                    >
                        Cancel order
                    </Button>
                    {cancelBlocked && (
                        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            This order has a bill or payment. Ask a manager to cancel it.
                        </p>
                    )}
                </div>
            )}

            <Modal
                isOpen={isCancelOpen}
                onClose={() => !updateStatus.isPending && setIsCancelOpen(false)}
                title="Cancel order"
                size="md"
            >
                <div className="p-6 space-y-4">
                    {isVoid && (
                        <p className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-sm text-amber-800 dark:text-amber-300">
                            This order already has {order.invoice_number ? `bill ${order.invoice_number}` : 'a payment'}.
                            Cancelling does not refund the customer.
                        </p>
                    )}
                    <div>
                        <label htmlFor={reasonId} className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                            Reason {reasonRequired ? <span className="text-red-500" aria-hidden="true">*</span> : '(optional)'}
                        </label>
                        <textarea
                            id={reasonId}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            maxLength={500}
                            rows={3}
                            required={reasonRequired}
                            autoFocus
                            placeholder="e.g. Customer left, wrong order"
                            className="block w-full rounded-md border border-mauve-200 dark:border-zinc-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                    </div>
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsCancelOpen(false)} disabled={updateStatus.isPending}>
                            Keep order
                        </Button>
                        <Button
                            variant="danger"
                            onClick={confirmCancel}
                            isLoading={pendingStatus === 'CANCELLED'}
                            disabled={reasonRequired && !reason.trim()}
                        >
                            Cancel order
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default OrderStatusActions;

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { useVoidLine } from '../api/ordersApi';

export interface VoidTarget {
    order_item_id?: string;
    order_deal_id?: string;
    label: string;
}

/** Ask why, then take the line off the order. */
const VoidLineModal: React.FC<{ orderId: string; target: VoidTarget; onClose: () => void }> = ({ orderId, target, onClose }) => {
    const voidLine = useVoidLine();
    const [reason, setReason] = useState('');

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!reason.trim()) return;
        try {
            await voidLine.mutateAsync({
                id: orderId, order_item_id: target.order_item_id, order_deal_id: target.order_deal_id, reason: reason.trim(),
            });
            toast.success('Removed from the order');
            onClose();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not void this'));
        }
    };

    return (
        <Modal isOpen onClose={onClose} title={`Void ${target.label}`} size="sm">
            <form onSubmit={submit} className="space-y-3">
                <input
                    type="text"
                    maxLength={500}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason (required)"
                    aria-label="Reason"
                    className="w-full px-3 py-2.5 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold text-neutral-900 dark:text-white focus:border-indigo-500"
                />
                <Button type="submit" className="w-full" disabled={!reason.trim()} isLoading={voidLine.isPending}>
                    Void
                </Button>
            </form>
        </Modal>
    );
};

export default VoidLineModal;

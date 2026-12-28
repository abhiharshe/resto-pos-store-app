import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import TablePickerModal from '../../tables/components/TablePickerModal';
import { Order, orderTablesLabel, useTransferTable } from '../api/ordersApi';

const CLOSED = ['COMPLETED', 'CANCELLED'];

/** Where a dine-in order sits, with "Move table" while it is open. */
const OrderTableInfo = ({ order }: { order: Order }) => {
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const transfer = useTransferTable();
    const label = orderTablesLabel(order);
    const canMove = order.order_type === 'DINE_IN' && !CLOSED.includes(order.status);

    if (order.order_type !== 'DINE_IN') return null;

    return (
        <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Table</h4>
            <div className="flex items-center justify-between gap-2 p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                    <i className="ri-layout-grid-line me-1.5" aria-hidden="true"></i>
                    {label || 'No table'}
                    {order.covers ? <span className="font-normal text-zinc-500"> · {order.covers} guests</span> : null}
                </span>
                {canMove && (
                    <Button size="sm" variant="outline" onClick={() => setIsPickerOpen(true)}>Move table</Button>
                )}
            </div>
            <TablePickerModal
                isOpen={isPickerOpen}
                onClose={() => setIsPickerOpen(false)}
                storeId={order.store?.id}
                mode="move"
                currentOrderId={order.id}
                initial={{ tableId: order.table_id ?? null, combinedTableIds: (order.tables || []).map(t => t.id).filter(id => id !== order.table_id) }}
                isSaving={transfer.isPending}
                onConfirm={async (choice) => {
                    try {
                        await transfer.mutateAsync({ orderId: order.id, tableId: choice.tableId, combinedTableIds: choice.combinedTableIds });
                        toast.success(`Moved to ${choice.label}`);
                        setIsPickerOpen(false);
                    } catch (error) {
                        toast.error(getApiErrorMessage(error, 'Could not move the order'));
                    }
                }}
            />
        </div>
    );
};

export default OrderTableInfo;

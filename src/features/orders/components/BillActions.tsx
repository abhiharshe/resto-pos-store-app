import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../../../components/common/Button';
import { useGetSettingsQuery } from '../../settings/api/settingsApi';
import { getApiErrorMessage } from '../../../utils/api';
import { formatCurrencySymbol } from '../../../utils/currency';
import { Order, useGenerateBill } from '../api/ordersApi';
import PrintSlip, { PaperWidth } from '../print/PrintSlip';
import { BillSlip, KitchenSlip } from '../print/slips';
import TakePaymentModal from './TakePaymentModal';
import RefundModal from './RefundModal';
import { useHasPermission } from '../../../hooks/usePermission';

const WIDTH_KEY = 'receiptWidth'; // each counter has its own printer

type Job = { kind: 'bill'; order: Order; duplicate: boolean } | { kind: 'kitchen'; order: Order };

/** Print Bill, Kitchen Ticket and Take Payment for one order. */
const BillActions: React.FC<{ order: Order; onChange?: (order: Order) => void }> = ({ order, onChange }) => {
    const { data: settings } = useGetSettingsQuery();
    const generateBill = useGenerateBill();
    const [paying, setPaying] = useState(false);
    const [refunding, setRefunding] = useState(false);
    const canRefund = useHasPermission('orders:void') && order.status !== 'DRAFT' && (order.amount_paid ?? 0) > 0;
    const [job, setJob] = useState<Job | null>(null);
    const [paper, setPaper] = useState<PaperWidth>(() => (localStorage.getItem(WIDTH_KEY) === '58' ? '58' : '80'));

    const printBill = async () => {
        // Drafts, cancelled orders without a bill, and orders from before GST billing get no number
        if (order.invoice_number || !order.billing_details) {
            setJob({ kind: 'bill', order, duplicate: !!order.invoice_number });
            return;
        }
        try {
            const billed = await generateBill.mutateAsync(order.id);
            onChange?.(billed);
            setJob({ kind: 'bill', order: billed, duplicate: false });
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not create the bill'));
        }
    };

    const choosePaper = (value: PaperWidth) => {
        localStorage.setItem(WIDTH_KEY, value);
        setPaper(value);
    };

    const isOpen = order.status !== 'DRAFT' && order.status !== 'CANCELLED';

    return (
        <div className="flex flex-wrap items-center gap-2">
            {order.status !== 'DRAFT' && (isOpen || order.invoice_number) && (
                <Button onClick={printBill} isLoading={generateBill.isPending} disabled={!!job} icon="ri-printer-line">
                    {order.invoice_number ? 'Reprint Bill' : 'Print Bill'}
                </Button>
            )}
            {isOpen && (
                <Button variant="outline" onClick={() => setJob({ kind: 'kitchen', order })} disabled={!!job} icon="ri-restaurant-line">
                    Kitchen Ticket
                </Button>
            )}
            {isOpen && order.payment_status !== 'PAID' && (
                <Button variant="outline" onClick={() => setPaying(true)} icon="ri-wallet-3-line">
                    Take Payment
                </Button>
            )}
            {canRefund && (
                <Button variant="outline" onClick={() => setRefunding(true)} icon="ri-refund-2-line">
                    Refund
                </Button>
            )}
            <select
                value={paper}
                onChange={(e) => choosePaper(e.target.value as PaperWidth)}
                title="Paper width"
                className="text-xs rounded-md border border-mauve-200 dark:border-zinc-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white py-2 px-1"
            >
                <option value="80">80 mm</option>
                <option value="58">58 mm</option>
            </select>

            <TakePaymentModal
                order={order}
                isOpen={paying}
                onClose={() => setPaying(false)}
                onPaid={onChange}
                currency={formatCurrencySymbol(settings?.currency)}
            />

            {refunding && (
                <RefundModal
                    order={order}
                    onClose={() => setRefunding(false)}
                    onRefunded={onChange}
                    currency={formatCurrencySymbol(settings?.currency)}
                />
            )}

            {job && (
                <PrintSlip paper={paper} onDone={() => setJob(null)}>
                    {job.kind === 'bill'
                        ? <BillSlip order={job.order} duplicate={job.duplicate} settings={settings} currency={formatCurrencySymbol(settings?.currency)} />
                        : <KitchenSlip order={job.order} />}
                </PrintSlip>
            )}
        </div>
    );
};

export default BillActions;

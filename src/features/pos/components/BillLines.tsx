import React from 'react';
import { getApiErrorMessage } from '../../../utils/api';
import type { useOrderPreview } from '../api/posApi';

const Line = ({ label, amount, className = '' }: { label: string; amount: number; className?: string }) => (
    <div className={`flex justify-between text-sm text-gray-600 dark:text-gray-400 ${className}`}>
        <span>{label}</span>
        <span className="font-semibold">{amount < 0 ? '- ' : ''}₹{Math.abs(amount).toFixed(2)}</span>
    </div>
);

/** The server's figures for the cart, down to the grand total. */
const BillLines: React.FC<{ preview: ReturnType<typeof useOrderPreview> }> = ({ preview }) => {
    const { data: bill, error, isFetching } = preview;

    if (error) {
        return <p className="text-xs font-semibold text-red-500">{getApiErrorMessage(error, 'Could not calculate the bill')}</p>;
    }
    if (!bill) {
        return <p className="text-sm text-gray-500">{isFetching ? 'Calculating…' : 'Add items to see the total'}</p>;
    }

    const taxed = bill.gst_scheme === 'REGULAR';
    return (
        <div className={`space-y-1 ${isFetching ? 'opacity-60' : ''}`}>
            <Line label="Subtotal" amount={bill.subtotal} />
            {bill.discount_amount > 0 && <Line label="Discount" amount={-bill.discount_amount} className="text-emerald-600!" />}
            {bill.packaging_charge > 0 && <Line label="Packaging" amount={bill.packaging_charge} />}
            {bill.delivery_charge > 0 && <Line label="Delivery" amount={bill.delivery_charge} />}
            {taxed && !bill.prices_include_tax && (
                <>
                    <Line label="CGST (2.5%)" amount={bill.cgst_amount} />
                    <Line label="SGST (2.5%)" amount={bill.sgst_amount} />
                </>
            )}
            {bill.round_off !== 0 && <Line label="Round off" amount={bill.round_off} />}
            <div className="flex justify-between items-center font-black text-lg text-neutral-900 dark:text-white pt-1.5 border-t border-mauve-200 dark:border-zinc-700">
                <span>Total</span>
                <span className="text-indigo-600 dark:text-indigo-400">₹{bill.total_amount.toFixed(2)}</span>
            </div>
            {taxed && bill.prices_include_tax && (
                <p className="text-[11px] text-gray-500">
                    Includes CGST ₹{bill.cgst_amount.toFixed(2)} and SGST ₹{bill.sgst_amount.toFixed(2)}
                </p>
            )}
        </div>
    );
};

export default BillLines;

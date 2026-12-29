import React, { useEffect, useState } from 'react';
import { PAYMENT_METHOD_LABELS, type PaymentCreate, type PaymentMethod } from '../api/ordersApi';
import { round2, tendersTotal } from '../utils/payments';

const METHODS: PaymentMethod[] = ['CASH', 'CARD', 'ONLINE'];
const ICONS: Record<PaymentMethod, string> = { CASH: 'ri-money-rupee-circle-line', CARD: 'ri-bank-card-line', ONLINE: 'ri-qr-code-line' };

interface TenderEntryProps {
    /** What is still owed before any of these tenders */
    balance: number;
    tenders: PaymentCreate[];
    onChange: (tenders: PaymentCreate[]) => void;
    /**
     * The tender being typed but not yet added, when it is complete. Lets the
     * cashier type the cash received and go straight to Pay.
     */
    onPendingChange?: (pending: PaymentCreate | null) => void;
    currency?: string;
}

/**
 * Take one or more tenders against a balance: part cash, part card, or several
 * cards when guests share the bill. Only cash may be more than is owed (the
 * rest is change).
 */
const TenderEntry: React.FC<TenderEntryProps> = ({ balance, tenders, onChange, onPendingChange, currency = '₹' }) => {
    const [method, setMethod] = useState<PaymentMethod>('CASH');
    const [amount, setAmount] = useState('');
    const [received, setReceived] = useState('');
    const [reference, setReference] = useState('');

    const remaining = Math.max(0, round2(balance - tendersTotal(tenders)));
    const typedAmount = parseFloat(amount);
    const typedReceived = parseFloat(received);
    const isCash = method === 'CASH';

    // An empty amount means "the rest"; for cash, money received above that is change
    const share = amount ? round2(typedAmount) : isCash && received ? Math.min(round2(typedReceived), remaining) : remaining;
    const tendered = isCash ? (received ? round2(typedReceived) : share) : undefined;
    const change = isCash && tendered !== undefined ? Math.max(0, round2(tendered - share)) : 0;

    let error: string | null = null;
    if (amount && !(typedAmount > 0)) error = 'Enter an amount above zero';
    else if (share > remaining + 0.005) error = `Only ${currency}${remaining.toFixed(2)} is still owed`;
    else if (isCash && received && !(typedReceived >= share)) error = 'Cash received is less than the amount';

    const canAdd = remaining > 0 && share > 0 && !error;
    const draft: PaymentCreate | null = canAdd
        ? { method, amount: share, tendered: isCash ? tendered : undefined, reference: !isCash && reference.trim() ? reference.trim() : undefined }
        : null;
    // Only something the cashier actually typed counts as pending
    const pending = draft && (amount || received || reference) ? draft : null;
    const pendingKey = JSON.stringify(pending);

    useEffect(() => {
        onPendingChange?.(pending);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pendingKey]);

    const reset = () => {
        setAmount('');
        setReceived('');
        setReference('');
    };

    const add = () => {
        if (!draft) return;
        onChange([...tenders, draft]);
        reset();
    };

    const inputClass = 'w-full px-3 py-2.5 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold focus:border-indigo-500';

    return (
        <div className="space-y-3">
            {tenders.length > 0 && (
                <ul className="space-y-1.5">
                    {tenders.map((t, i) => (
                        <li key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-sm">
                            <span className="flex items-center gap-2 text-neutral-800 dark:text-zinc-200">
                                <i className={ICONS[t.method]}></i>
                                {PAYMENT_METHOD_LABELS[t.method]}
                                {t.reference && <span className="text-xs text-zinc-500">· {t.reference}</span>}
                                {t.tendered != null && t.tendered > t.amount && (
                                    <span className="text-xs text-zinc-500">· got {currency}{t.tendered.toFixed(2)}, change {currency}{(t.tendered - t.amount).toFixed(2)}</span>
                                )}
                            </span>
                            <span className="flex items-center gap-2">
                                <span className="font-semibold">{currency}{t.amount.toFixed(2)}</span>
                                <button
                                    type="button"
                                    onClick={() => onChange(tenders.filter((_, j) => j !== i))}
                                    className="text-zinc-400 hover:text-red-500"
                                    aria-label="Remove payment"
                                >
                                    <i className="ri-close-line"></i>
                                </button>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Still owed</span>
                <span className={`font-black ${remaining > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{currency}{remaining.toFixed(2)}</span>
            </div>

            {remaining > 0 && (
                <div className="space-y-3 p-3 rounded-2xl border border-zinc-100 dark:border-mauve-800">
                    <div className="flex gap-2">
                        {METHODS.map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => setMethod(m)}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-semibold transition-all ${method === m
                                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400'
                                    : 'border-zinc-100 dark:border-mauve-800 text-zinc-500'
                                    }`}
                            >
                                <i className={ICONS[m]}></i>
                                {PAYMENT_METHOD_LABELS[m]}
                            </button>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                            <span className="text-[10px] font-semibold text-zinc-400 uppercase">Amount</span>
                            <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={amount}
                                placeholder={remaining.toFixed(2)}
                                onChange={(e) => setAmount(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && add()}
                                className={inputClass}
                            />
                        </label>
                        {isCash ? (
                            <label className="space-y-1">
                                <span className="text-[10px] font-semibold text-zinc-400 uppercase">Cash received</span>
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={received}
                                    placeholder={share.toFixed(2)}
                                    onChange={(e) => setReceived(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && add()}
                                    className={inputClass}
                                />
                            </label>
                        ) : (
                            <label className="space-y-1">
                                <span className="text-[10px] font-semibold text-zinc-400 uppercase">Reference</span>
                                <input
                                    type="text"
                                    maxLength={100}
                                    value={reference}
                                    placeholder="Slip / UPI ref"
                                    onChange={(e) => setReference(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && add()}
                                    className={inputClass}
                                />
                            </label>
                        )}
                    </div>
                    {isCash && change > 0 && !error && (
                        <p className="text-sm font-semibold text-emerald-600">Change back {currency}{change.toFixed(2)}</p>
                    )}
                    {error && <p className="text-xs font-semibold text-red-500">{error}</p>}
                    <button
                        type="button"
                        onClick={add}
                        disabled={!canAdd}
                        className="w-full py-2 rounded-xl text-sm font-semibold border border-dashed border-indigo-300 text-indigo-600 dark:text-indigo-400 disabled:opacity-40"
                    >
                        <i className="ri-add-line"></i> Add {PAYMENT_METHOD_LABELS[method].toLowerCase()} {currency}{share.toFixed(2)}
                    </button>
                </div>
            )}
        </div>
    );
};

export default TenderEntry;

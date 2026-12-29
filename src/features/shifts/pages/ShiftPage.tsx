import React, { useState } from 'react';
import moment from 'moment';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../../app/hooks';
import { Button } from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { getApiErrorMessage } from '../../../utils/api';
import { formatCurrencySymbol } from '../../../utils/currency';
import { useGetSettingsQuery } from '../../settings/api/settingsApi';
import { useStores } from '../../stores/api/storesApi';
import PrintSlip, { PaperWidth } from '../../orders/print/PrintSlip';
import {
    shiftLabel,
    useOpenShift,
    useShiftReport,
    useShifts,
    type CashMovementType,
    type Shift,
} from '../api/shiftsApi';
import CashMovementModal from '../components/CashMovementModal';
import CloseShiftModal from '../components/CloseShiftModal';
import ShiftReportSlip from '../components/ShiftReportSlip';

const inputClass = 'w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl outline-none text-sm font-semibold text-neutral-900 dark:text-white focus:border-indigo-500';

const ShiftPage: React.FC = () => {
    const user = useAppSelector((s) => s.auth.user);
    const isSuper = user?.role === 'SUPER_ADMIN';
    const { data: stores = [] } = useStores();
    const { data: settings } = useGetSettingsQuery();
    const currency = formatCurrencySymbol(settings?.currency);

    const [selectedStoreId, setSelectedStoreId] = useState<string>('');
    const storeId = isSuper ? (selectedStoreId || stores[0]?.id || '') : (user?.store_id || '');

    const { data: shifts = [], isLoading } = useShifts(storeId || undefined);
    const openShiftMutation = useOpenShift();

    const [label, setLabel] = useState('');
    const [openingFloat, setOpeningFloat] = useState('0');
    const [notes, setNotes] = useState('');
    const [movementTarget, setMovementTarget] = useState<{ shift: Shift; type: CashMovementType } | null>(null);
    const [closingShift, setClosingShift] = useState<Shift | null>(null);
    const [reportShiftId, setReportShiftId] = useState<string | null>(null);
    const [paper] = useState<PaperWidth>(() => (localStorage.getItem('receiptWidth') === '58' ? '58' : '80'));

    const reportQuery = useShiftReport(reportShiftId);

    const openShifts = shifts.filter((s) => s.is_open);
    const closedShifts = shifts.filter((s) => !s.is_open);

    const handleOpenShift = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!storeId) {
            toast.error('Select a store first');
            return;
        }
        const floatVal = parseFloat(openingFloat || '0');
        if (Number.isNaN(floatVal) || floatVal < 0) {
            toast.error('Opening float must be 0 or more');
            return;
        }
        try {
            await openShiftMutation.mutateAsync({
                store_id: storeId,
                opening_float: floatVal,
                label: label.trim() || undefined,
                notes: notes.trim() || undefined,
            });
            toast.success('Shift opened');
            setLabel('');
            setOpeningFloat('0');
            setNotes('');
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'Could not open shift'));
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Shifts & Cash Drawer</h1>
                    <p className="text-sm text-zinc-500">Open one or more register shifts, record pay-ins/pay-outs, and close with a Z report.</p>
                </div>
                {isSuper && stores.length > 0 && (
                    <select
                        value={storeId}
                        onChange={(e) => setSelectedStoreId(e.target.value)}
                        aria-label="Store"
                        className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm font-semibold text-neutral-900 dark:text-white"
                    >
                        {stores.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                )}
            </div>

            {/* Open new shift */}
            <Card className="space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Open a New Shift</h2>
                <form onSubmit={handleOpenShift} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                        <label className="text-xs font-semibold text-zinc-500 block mb-1">Label (optional)</label>
                        <input
                            type="text"
                            maxLength={100}
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            placeholder="Counter 1"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-zinc-500 block mb-1">Opening float ({currency})</label>
                        <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={openingFloat}
                            onChange={(e) => setOpeningFloat(e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-zinc-500 block mb-1">Notes (optional)</label>
                        <input
                            type="text"
                            maxLength={500}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Handover note"
                            className={inputClass}
                        />
                    </div>
                    <Button type="submit" isLoading={openShiftMutation.isPending} disabled={!storeId} icon="ri-safe-2-line">
                        Open Shift
                    </Button>
                </form>
            </Card>

            {/* Open shifts */}
            <div className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                    Open Shifts ({openShifts.length})
                </h2>
                {isLoading ? (
                    <p className="text-sm text-zinc-500">Loading shifts…</p>
                ) : openShifts.length === 0 ? (
                    <Card>
                        <p className="text-sm text-zinc-500">No shift is currently open for this store.</p>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {openShifts.map((shift) => {
                            const t = shift.totals;
                            return (
                                <Card key={shift.id} className="space-y-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-lg font-black text-neutral-900 dark:text-white">{shiftLabel(shift)}</h3>
                                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                                    Open
                                                </span>
                                            </div>
                                            <p className="text-xs text-zinc-500">
                                                Opened {moment(shift.opened_at).format('DD MMM, h:mm A')}
                                                {shift.opened_by_name ? ` · ${shift.opened_by_name}` : ''}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-semibold uppercase text-zinc-400">Expected cash</p>
                                            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                                                {currency}{(t?.expected_cash ?? shift.opening_float).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 text-xs">
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Float</p>
                                            <p className="font-bold text-neutral-900 dark:text-white">{currency}{shift.opening_float.toFixed(2)}</p>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Cash sales</p>
                                            <p className="font-bold text-neutral-900 dark:text-white">{currency}{(t?.cash_sales ?? 0).toFixed(2)}</p>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Cash refunds</p>
                                            <p className="font-bold text-red-500">-{currency}{(t?.cash_refunds ?? 0).toFixed(2)}</p>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Pay in / out</p>
                                            <p className="font-bold text-neutral-900 dark:text-white">
                                                +{currency}{(t?.pay_ins ?? 0).toFixed(0)} / -{currency}{(t?.pay_outs ?? 0).toFixed(0)}
                                            </p>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Card (net)</p>
                                            <p className="font-bold text-neutral-900 dark:text-white">{currency}{(t?.card_net ?? 0).toFixed(2)}</p>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                                            <p className="text-zinc-400">Online (net)</p>
                                            <p className="font-bold text-neutral-900 dark:text-white">{currency}{(t?.online_net ?? 0).toFixed(2)}</p>
                                        </div>
                                    </div>

                                    {shift.movements.length > 0 && (
                                        <div className="text-xs space-y-1 border-t border-zinc-100 dark:border-mauve-800 pt-2">
                                            <p className="font-semibold text-zinc-400 uppercase">Recent movements</p>
                                            {shift.movements.map((m) => (
                                                <div key={m.id} className="flex justify-between gap-2">
                                                    <span className="text-zinc-500">{m.type === 'PAY_IN' ? 'Pay in' : 'Pay out'} · {m.reason}</span>
                                                    <span className={`font-semibold ${m.type === 'PAY_IN' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                        {m.type === 'PAY_IN' ? '+' : '-'}{currency}{m.amount.toFixed(2)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        <Button size="sm" variant="outline" icon="ri-add-line" onClick={() => setMovementTarget({ shift, type: 'PAY_IN' })}>
                                            Pay In
                                        </Button>
                                        <Button size="sm" variant="outline" icon="ri-subtract-line" onClick={() => setMovementTarget({ shift, type: 'PAY_OUT' })}>
                                            Pay Out
                                        </Button>
                                        <Button size="sm" variant="outline" icon="ri-printer-line" onClick={() => setReportShiftId(shift.id)}>
                                            X Report
                                        </Button>
                                        <Button size="sm" icon="ri-lock-line" onClick={() => setClosingShift(shift)}>
                                            Close Shift
                                        </Button>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Closed shifts history */}
            <div className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                    Past Shifts
                </h2>
                <Card>
                    {closedShifts.length === 0 ? (
                        <p className="text-sm text-zinc-500">No closed shifts yet.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="text-[11px] uppercase text-zinc-400 border-b border-zinc-100 dark:border-mauve-800">
                                    <tr>
                                        <th className="py-2 pr-3">Shift</th>
                                        <th className="py-2 pr-3">Opened</th>
                                        <th className="py-2 pr-3">Closed</th>
                                        <th className="py-2 pr-3 text-right">Expected</th>
                                        <th className="py-2 pr-3 text-right">Counted</th>
                                        <th className="py-2 pr-3 text-right">Variance</th>
                                        <th className="py-2 text-right">Z Report</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {closedShifts.map((s) => {
                                        const v = s.variance ?? 0;
                                        return (
                                            <tr key={s.id} className="border-b border-zinc-100 dark:border-mauve-800/60 last:border-0">
                                                <td className="py-2.5 pr-3 font-semibold text-neutral-900 dark:text-white">{shiftLabel(s)}</td>
                                                <td className="py-2.5 pr-3 text-zinc-500">{moment(s.opened_at).format('DD MMM, h:mm A')}</td>
                                                <td className="py-2.5 pr-3 text-zinc-500">{s.closed_at ? moment(s.closed_at).format('DD MMM, h:mm A') : '-'}</td>
                                                <td className="py-2.5 pr-3 text-right">{currency}{(s.expected_cash ?? 0).toFixed(2)}</td>
                                                <td className="py-2.5 pr-3 text-right">{currency}{(s.counted_cash ?? 0).toFixed(2)}</td>
                                                <td className={`py-2.5 pr-3 text-right font-semibold ${v === 0 ? 'text-emerald-600' : v > 0 ? 'text-indigo-600' : 'text-red-500'}`}>
                                                    {v >= 0 ? '+' : ''}{currency}{v.toFixed(2)}
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    <Button size="sm" variant="outline" icon="ri-printer-line" onClick={() => setReportShiftId(s.id)}>
                                                        Print Z
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>

            {movementTarget && (
                <CashMovementModal
                    shift={movementTarget.shift}
                    initialType={movementTarget.type}
                    currency={currency}
                    onClose={() => setMovementTarget(null)}
                />
            )}

            {closingShift && (
                <CloseShiftModal
                    shift={closingShift}
                    currency={currency}
                    onClose={() => setClosingShift(null)}
                    onClosed={(closed) => setReportShiftId(closed.id)}
                />
            )}

            {reportShiftId && reportQuery.data && (
                <PrintSlip paper={paper} onDone={() => setReportShiftId(null)}>
                    <ShiftReportSlip report={reportQuery.data} currency={currency} />
                </PrintSlip>
            )}
        </div>
    );
};

export default ShiftPage;

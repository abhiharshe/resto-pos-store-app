import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../../app/hooks';
import { Button } from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { formatCurrencySymbol } from '../../../utils/currency';
import { useGetSettingsQuery } from '../../settings/api/settingsApi';
import { useStores } from '../../stores/api/storesApi';
import {
    downloadReportCsv,
    useDiscountsReport,
    usePnlReport,
    useSalesReport,
    useTaxReport,
    useVoidsReport,
} from '../api/reportsApi';

type Tab = 'sales' | 'tax' | 'discounts' | 'voids' | 'pnl';

const todayStr = () => new Date().toISOString().slice(0, 10);
const daysAgoStr = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);

const ReportsPage: React.FC = () => {
    const user = useAppSelector((s) => s.auth.user);
    const isSuper = user?.role === 'SUPER_ADMIN';
    const { data: stores = [] } = useStores();
    const { data: settings } = useGetSettingsQuery();
    const currency = formatCurrencySymbol(settings?.currency);

    const [tab, setTab] = useState<Tab>('sales');
    const [storeId, setStoreId] = useState<string>('');
    const [startDate, setStartDate] = useState<string>(daysAgoStr(29));
    const [endDate, setEndDate] = useState<string>(todayStr());

    const params = {
        store_id: isSuper ? (storeId || undefined) : (user?.store_id || undefined),
        start_date: startDate,
        end_date: endDate,
    };

    const sales = useSalesReport(params);
    const tax = useTaxReport(params);
    const discounts = useDiscountsReport(params);
    const voids = useVoidsReport(params);
    const pnl = usePnlReport(params);

    const exportCsv = async () => {
        try {
            await downloadReportCsv(tab, params);
        } catch {
            toast.error('Could not export CSV');
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Reports</h1>
                    <p className="text-sm text-zinc-500">Sales (net of refunds), GST tax, discounts, voids, and P&L.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isSuper && (
                        <select
                            value={storeId}
                            onChange={(e) => setStoreId(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm"
                        >
                            <option value="">All stores</option>
                            {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    )}
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm" />
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm" />
                    <Button variant="outline" icon="ri-download-2-line" onClick={exportCsv}>Export CSV</Button>
                </div>
            </div>

            <div className="flex gap-2 border-b border-zinc-200 dark:border-mauve-800 overflow-x-auto">
                {(['sales', 'tax', 'discounts', 'voids', 'pnl'] as Tab[]).map((t) => (
                    <button
                        key={t}
                        type="button"
                        onClick={() => setTab(t)}
                        className={`px-4 py-2 text-sm font-semibold border-b-2 whitespace-nowrap capitalize ${tab === t ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-zinc-500'}`}
                    >
                        {t === 'voids' ? 'Voids & Refunds' : t === 'pnl' ? 'Profit & Loss' : t}
                    </button>
                ))}
            </div>

            {tab === 'sales' && sales.data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <Card><p className="text-xs text-zinc-400 uppercase">Net Revenue</p><p className="text-2xl font-black">{currency}{sales.data.summary.net_revenue.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Gross / Refunds</p><p className="text-lg font-bold">{currency}{sales.data.summary.gross_revenue.toFixed(2)} / -{currency}{sales.data.summary.refunds.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Orders</p><p className="text-2xl font-black">{sales.data.summary.order_count}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Avg Order</p><p className="text-2xl font-black">{currency}{sales.data.summary.avg_order_value.toFixed(2)}</p></Card>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">By Payment Method (Net)</h3>
                            {sales.data.by_payment_method.map((m) => (
                                <div key={m.method} className="flex justify-between py-1 text-sm"><span>{m.method} ({m.count})</span><span className="font-semibold">{currency}{m.net_amount.toFixed(2)}</span></div>
                            ))}
                        </Card>
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">By Order Type</h3>
                            {sales.data.by_order_type.map((t) => (
                                <div key={t.order_type} className="flex justify-between py-1 text-sm"><span>{t.order_type} ({t.order_count})</span><span className="font-semibold">{currency}{t.revenue.toFixed(2)}</span></div>
                            ))}
                        </Card>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">By Item</h3>
                            {sales.data.by_item.slice(0, 15).map((i) => (
                                <div key={i.item_id} className="flex justify-between py-1 text-sm"><span>{i.name} × {i.quantity}</span><span className="font-semibold">{currency}{i.revenue.toFixed(2)}</span></div>
                            ))}
                        </Card>
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">By Category</h3>
                            {sales.data.by_category.map((c) => (
                                <div key={c.category_id} className="flex justify-between py-1 text-sm"><span>{c.name} × {c.quantity}</span><span className="font-semibold">{currency}{c.revenue.toFixed(2)}</span></div>
                            ))}
                        </Card>
                    </div>
                </div>
            )}

            {tab === 'tax' && tax.data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <Card><p className="text-xs text-zinc-400 uppercase">Taxable Value</p><p className="text-2xl font-black">{currency}{tax.data.summary.taxable_value.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">CGST</p><p className="text-2xl font-black">{currency}{tax.data.summary.cgst_amount.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">SGST</p><p className="text-2xl font-black">{currency}{tax.data.summary.sgst_amount.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Invoices</p><p className="text-2xl font-black">{tax.data.summary.invoice_count}</p></Card>
                    </div>
                    <Card>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs uppercase text-zinc-400 border-b border-zinc-200 dark:border-mauve-800"><tr><th className="py-2">Invoice</th><th>Order</th><th className="text-right">Taxable</th><th className="text-right">CGST</th><th className="text-right">SGST</th><th className="text-right">Total</th></tr></thead>
                                <tbody>
                                    {tax.data.invoices.map((inv) => (
                                        <tr key={inv.invoice_number} className="border-b border-zinc-100 dark:border-mauve-800/60 last:border-0"><td className="py-2 font-semibold">{inv.invoice_number}</td><td>{inv.order_number}</td><td className="text-right">{currency}{inv.taxable_value.toFixed(2)}</td><td className="text-right">{currency}{inv.cgst_amount.toFixed(2)}</td><td className="text-right">{currency}{inv.sgst_amount.toFixed(2)}</td><td className="text-right font-semibold">{currency}{inv.total_amount.toFixed(2)}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            )}

            {tab === 'discounts' && discounts.data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <Card><p className="text-xs text-zinc-400 uppercase">Total Discount</p><p className="text-2xl font-black">{currency}{discounts.data.summary.total_discount.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Discounted Orders</p><p className="text-2xl font-black">{discounts.data.summary.discounted_orders}</p></Card>
                    </div>
                    <Card>
                        {discounts.data.by_code.map((c) => (
                            <div key={c.code} className="flex justify-between py-1.5 text-sm border-b border-zinc-100 dark:border-mauve-800/60 last:border-0"><span className="font-semibold">{c.code} ({c.uses})</span><span>{currency}{c.total_discount.toFixed(2)}</span></div>
                        ))}
                    </Card>
                </div>
            )}

            {tab === 'voids' && voids.data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                        <Card><p className="text-xs text-zinc-400 uppercase">Line Voids ({voids.data.summary.void_count})</p><p className="text-2xl font-black">{currency}{voids.data.summary.void_total.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Cancellations ({voids.data.summary.cancelled_count})</p><p className="text-2xl font-black">{currency}{voids.data.summary.cancelled_total.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Refunds ({voids.data.summary.refund_count})</p><p className="text-2xl font-black text-red-500">{currency}{voids.data.summary.refund_total.toFixed(2)}</p></Card>
                    </div>
                    <Card>
                        <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">Refunds</h3>
                        {voids.data.refunds.map((r) => (
                            <div key={r.id} className="flex justify-between py-1 text-sm"><span>{r.method} · {r.reason}</span><span className="font-semibold text-red-500">{currency}{r.amount.toFixed(2)}</span></div>
                        ))}
                    </Card>
                </div>
            )}

            {tab === 'pnl' && pnl.data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Card><p className="text-xs text-zinc-400 uppercase">Net Revenue</p><p className="text-2xl font-black">{currency}{pnl.data.summary.net_revenue.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Expenses</p><p className="text-2xl font-black text-amber-600">{currency}{pnl.data.summary.expenses.toFixed(2)}</p></Card>
                        <Card><p className="text-xs text-zinc-400 uppercase">Profit / Loss</p><p className={`text-2xl font-black ${pnl.data.summary.profit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{currency}{pnl.data.summary.profit.toFixed(2)}</p></Card>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">By Store</h3>
                            {pnl.data.by_store.map((s) => (
                                <div key={s.store_id} className="flex justify-between py-1.5 text-sm border-b border-zinc-100 dark:border-mauve-800/60 last:border-0">
                                    <span className="font-semibold">{s.store_name}</span>
                                    <span className={s.profit >= 0 ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>{currency}{s.profit.toFixed(2)}</span>
                                </div>
                            ))}
                        </Card>
                        <Card>
                            <h3 className="text-xs font-semibold uppercase text-zinc-400 mb-2">Expenses by Type</h3>
                            {pnl.data.expenses_by_type.map((e) => (
                                <div key={e.type} className="flex justify-between py-1.5 text-sm border-b border-zinc-100 dark:border-mauve-800/60 last:border-0"><span>{e.type}</span><span className="font-semibold">{currency}{e.amount.toFixed(2)}</span></div>
                            ))}
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsPage;

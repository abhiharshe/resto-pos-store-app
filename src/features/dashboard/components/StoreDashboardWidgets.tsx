import React from 'react';
import Card from '../../../components/common/Card';
import { formatCurrency } from '../../../utils/currency';
import type { HourlySalesPoint, ItemStatusCount, SalesByItemStat } from '../api/dashboardApi';

/** Small building blocks shared by the manager, cashier and chef dashboards. */

const formatMoney = (currency: string, amount?: number | null) => formatCurrency(amount, currency);

const humanize = (value: string) =>
    value.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

interface MetricTileProps {
    label: string;
    value: React.ReactNode;
    icon: string;
    isLoading?: boolean;
    /** Growth vs the previous period of the same length */
    trendPct?: number | null;
    hint?: string;
    onClick?: () => void;
}

export const MetricTile: React.FC<MetricTileProps> = ({ label, value, icon, isLoading, trendPct, hint, onClick }) => {
    const hasTrend = trendPct !== undefined && trendPct !== null;
    const up = (trendPct ?? 0) >= 0;
    const content = (
        <>
            <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{label}</p>
                <i className={`${icon} text-xl text-mauve-500 dark:text-mauve-300`} aria-hidden="true" />
            </div>
            {isLoading ? (
                <div className="mt-3 h-8 w-28 rounded bg-zinc-100 dark:bg-neutral-700 animate-pulse" />
            ) : (
                <p className="mt-2 text-2xl font-bold text-neutral-900 dark:text-white tabular-nums">{value}</p>
            )}
            <div className="mt-1 min-h-5 text-xs text-zinc-500 dark:text-zinc-400">
                {hasTrend && !isLoading && (
                    <span className={up ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}>
                        <i className={up ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} aria-hidden="true" />
                        {Math.abs(trendPct as number)}% <span className="text-zinc-500 dark:text-zinc-400">vs previous period</span>
                    </span>
                )}
                {!hasTrend && hint}
            </div>
        </>
    );

    if (onClick) {
        return (
            <button
                type="button"
                onClick={onClick}
                className="text-left bg-white dark:bg-neutral-800 border border-zinc-100 dark:border-mauve-800 rounded-lg shadow-sm p-4 hover:border-mauve-300 dark:hover:border-mauve-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mauve-500"
            >
                {content}
            </button>
        );
    }
    return <Card>{content}</Card>;
};

export const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
    <div className="mb-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
    </div>
);

export const EmptyState: React.FC<{ icon: string; message: string }> = ({ icon, message }) => (
    <div className="h-40 flex flex-col items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
        <i className={`${icon} text-3xl mb-2 opacity-60`} aria-hidden="true" />
        <span>{message}</span>
    </div>
);

/** Bars for each hour that had sales, plus the hours in between. */
export const HourlySalesChart: React.FC<{ points: HourlySalesPoint[]; currency: string }> = ({ points, currency }) => {
    const active = points.filter((p) => p.order_count > 0);
    if (active.length === 0) {
        return <EmptyState icon="ri-bar-chart-2-line" message="No sales in this period" />;
    }
    const first = active[0].hour;
    const last = active[active.length - 1].hour;
    const shown = points.filter((p) => p.hour >= first && p.hour <= last);
    const max = Math.max(...shown.map((p) => p.revenue), 1);

    return (
        <div>
            <div className="h-48 flex items-end gap-1" role="list" aria-label="Sales by hour">
                {shown.map((p) => (
                    <div
                        key={p.hour}
                        role="listitem"
                        className="flex-1 h-full flex flex-col justify-end items-center gap-1"
                        title={`${String(p.hour).padStart(2, '0')}:00 · ${formatMoney(currency, p.revenue)} · ${p.order_count} orders`}
                        aria-label={`${String(p.hour).padStart(2, '0')}:00, ${formatMoney(currency, p.revenue)}, ${p.order_count} orders`}
                    >
                        <div
                            className="w-full rounded-t bg-mauve-500 dark:bg-mauve-400 min-h-[2px]"
                            style={{ height: `${(p.revenue / max) * 100}%` }}
                        />
                    </div>
                ))}
            </div>
            <div className="flex gap-1 mt-1">
                {shown.map((p) => (
                    <span key={p.hour} className="flex-1 text-center text-[10px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {p.hour}
                    </span>
                ))}
            </div>
        </div>
    );
};

interface ShareRow {
    key: string;
    label: string;
    count: number;
    revenue: number;
    percentage: number;
}

export const ShareList: React.FC<{ rows: ShareRow[]; currency: string; emptyMessage: string }> = ({ rows, currency, emptyMessage }) => {
    if (rows.length === 0) return <EmptyState icon="ri-pie-chart-line" message={emptyMessage} />;
    return (
        <ul className="space-y-3">
            {rows.map((row) => (
                <li key={row.key}>
                    <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-neutral-800 dark:text-zinc-200">{humanize(row.label)}</span>
                        <span className="tabular-nums text-neutral-900 dark:text-white">
                            {formatMoney(currency, row.revenue)}
                            <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">{row.count} orders</span>
                        </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-zinc-100 dark:bg-neutral-700 overflow-hidden">
                        <div className="h-full rounded-full bg-mauve-500 dark:bg-mauve-400" style={{ width: `${row.percentage}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
};

export const TopItemsList: React.FC<{ items: SalesByItemStat[]; currency: string }> = ({ items, currency }) => {
    if (items.length === 0) return <EmptyState icon="ri-restaurant-line" message="No items sold in this period" />;
    return (
        <ol className="divide-y divide-zinc-100 dark:divide-neutral-700">
            {items.map((item, i) => (
                <li key={item.menu_item_id} className="flex items-center gap-3 py-2">
                    <span className="w-5 text-xs font-semibold text-zinc-500 tabular-nums">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">{item.menu_item_name}</p>
                        {item.category_name && <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{item.category_name}</p>}
                    </div>
                    <div className="text-right">
                        <p className="text-sm tabular-nums text-neutral-900 dark:text-white">{item.quantity_sold} sold</p>
                        <p className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{formatMoney(currency, item.total_revenue)}</p>
                    </div>
                </li>
            ))}
        </ol>
    );
};

const ITEM_STATUSES: { status: string; label: string; tone: string }[] = [
    { status: 'PENDING', label: 'Waiting', tone: 'text-amber-700 dark:text-amber-400' },
    { status: 'PREPARING', label: 'Preparing', tone: 'text-blue-700 dark:text-blue-400' },
    { status: 'READY', label: 'Ready', tone: 'text-green-700 dark:text-green-400' },
];

/** Item counts across all open orders, as the kitchen sees them. */
export const KitchenLoad: React.FC<{ items: ItemStatusCount[]; openOrders: number; isLoading?: boolean }> = ({ items, openOrders, isLoading }) => {
    const count = (status: string) => items.find((i) => i.status === status)?.count ?? 0;
    return (
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
                <dt className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Open orders</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums text-neutral-900 dark:text-white">{isLoading ? '–' : openOrders}</dd>
            </div>
            {ITEM_STATUSES.map((s) => (
                <div key={s.status}>
                    <dt className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{s.label} items</dt>
                    <dd className={`mt-1 text-3xl font-bold tabular-nums ${s.tone}`}>{isLoading ? '–' : count(s.status)}</dd>
                </div>
            ))}
        </dl>
    );
};

export const ErrorBanner: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
    <div role="alert" className="flex items-center justify-between gap-4 p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-900/10 dark:text-red-300">
        <span>{message}</span>
        <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">Retry</button>
    </div>
);

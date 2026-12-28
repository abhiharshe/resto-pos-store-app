import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import Card from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { DateRangePicker, type DateRangeValue } from '../../../components/common/DateRangePicker';
import { useAppSelector } from '../../../app/hooks';
import { formatCurrency, formatCurrencySymbol } from '../../../utils/currency';
import { getApiErrorMessage } from '../../../utils/api';
import { useStoreDashboard } from '../api/dashboardApi';
import {
    ErrorBanner,
    HourlySalesChart,
    KitchenLoad,
    MetricTile,
    SectionTitle,
    ShareList,
    TopItemsList
} from './StoreDashboardWidgets';

const formatRange = (start?: string, end?: string) => {
    if (!start || !end) return '';
    if (start === end) return dayjs(start).format('D MMM YYYY');
    return `${dayjs(start).format('D MMM')} – ${dayjs(end).format('D MMM YYYY')}`;
};

const ManagerDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const { globalSettings } = useAppSelector((state) => state.settings);
    const currency = formatCurrencySymbol(globalSettings?.currency);

    // Empty range = today in the store's own time zone (the server decides)
    const [range, setRange] = useState<DateRangeValue>({ startDate: null, endDate: null });
    const { data, isLoading, isError, error, refetch, isFetching } = useStoreDashboard({
        startDate: range.startDate,
        endDate: range.endDate ?? range.startDate,
    });
    const sales = data?.sales;
    const isToday = !range.startDate;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">
                        {data?.store_name || user?.store?.name || 'Your store'}
                    </h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        {isToday ? 'Today' : 'Selected period'}
                        {data && ` · ${formatRange(data.start_date, data.end_date)}`}
                        {data && ` · times in ${data.timezone}`}
                    </p>
                </div>
                <div className="flex items-end gap-2">
                    <div className="w-72">
                        <DateRangePicker
                            label="Period"
                            placeholder="Today"
                            value={range}
                            onChange={setRange}
                            align="right"
                        />
                    </div>
                    {!isToday && (
                        <Button variant="outline" size="md" onClick={() => setRange({ startDate: null, endDate: null })}>
                            Today
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        size="md"
                        onClick={() => refetch()}
                        isLoading={isFetching}
                        aria-label="Refresh dashboard"
                        icon="ri-refresh-line"
                    />
                </div>
            </div>

            {isError && <ErrorBanner message={getApiErrorMessage(error)} onRetry={() => refetch()} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sales !== null && (
                    <>
                        <MetricTile
                            label="Revenue"
                            icon="ri-funds-box-line"
                            isLoading={isLoading}
                            value={formatCurrency(sales?.total_revenue, currency)}
                            trendPct={sales?.revenue_growth_pct}
                        />
                        <MetricTile
                            label="Orders"
                            icon="ri-file-list-3-line"
                            isLoading={isLoading}
                            value={(sales?.total_orders ?? 0).toLocaleString('en-IN')}
                            trendPct={sales?.orders_growth_pct}
                        />
                        <MetricTile
                            label="Average order"
                            icon="ri-coupon-3-line"
                            isLoading={isLoading}
                            value={formatCurrency(sales?.average_ticket, currency)}
                            trendPct={sales?.average_ticket_growth_pct}
                        />
                    </>
                )}
                <MetricTile
                    label="Unpaid orders"
                    icon="ri-wallet-3-line"
                    isLoading={isLoading}
                    value={data?.unpaid_orders ?? 0}
                    hint={sales ? `${sales.cancelled_orders} cancelled in this period` : 'In this period'}
                    onClick={() => navigate('/orders')}
                />
            </div>

            <Card>
                <SectionTitle title="Right now" subtitle="Open orders and kitchen items, whatever day they were placed" />
                <KitchenLoad
                    items={data?.live.items_by_status ?? []}
                    openOrders={data?.live.open_orders ?? 0}
                    isLoading={isLoading}
                />
            </Card>

            {sales === null ? (
                <Card>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        Sales figures need the "orders:manage" permission. Ask a store admin if you need them.
                    </p>
                </Card>
            ) : (
                <>
                    <Card>
                        <SectionTitle title="Sales by hour" subtitle="Store-local time, orders not cancelled" />
                        {isLoading ? (
                            <div className="h-48 rounded bg-zinc-100 dark:bg-neutral-700 animate-pulse" />
                        ) : (
                            <HourlySalesChart points={sales?.hourly_sales ?? []} currency={currency} />
                        )}
                    </Card>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <Card>
                            <SectionTitle title="By order type" />
                            <ShareList
                                currency={currency}
                                emptyMessage="No orders in this period"
                                rows={(sales?.sales_by_order_type ?? []).map((r) => ({
                                    key: r.order_type, label: r.order_type, count: r.count, revenue: r.revenue, percentage: r.percentage,
                                }))}
                            />
                        </Card>
                        <Card>
                            <SectionTitle title="By payment method" />
                            <ShareList
                                currency={currency}
                                emptyMessage="No orders in this period"
                                rows={(sales?.sales_by_payment_method ?? []).map((r) => ({
                                    key: r.payment_method, label: r.payment_method, count: r.count, revenue: r.revenue, percentage: r.percentage,
                                }))}
                            />
                        </Card>
                        <Card>
                            <SectionTitle title="Top items" subtitle="By quantity sold" />
                            <TopItemsList items={sales?.top_selling_items ?? []} currency={currency} />
                        </Card>
                    </div>
                </>
            )}
        </div>
    );
};

export default ManagerDashboard;

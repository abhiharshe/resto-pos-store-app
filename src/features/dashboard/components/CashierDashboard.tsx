import { useNavigate } from 'react-router-dom';
import Card from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { useAppSelector } from '../../../app/hooks';
import { formatCurrency, formatCurrencySymbol } from '../../../utils/currency';
import { getApiErrorMessage } from '../../../utils/api';
import { useStoreDashboard } from '../api/dashboardApi';
import { ErrorBanner, MetricTile } from './StoreDashboardWidgets';

const CashierDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const { globalSettings } = useAppSelector((state) => state.settings);
    const currency = formatCurrencySymbol(globalSettings?.currency);

    // No dates: today in the store's own time zone
    const { data, isLoading, isError, error, refetch } = useStoreDashboard();
    const storeName = data?.store_name || user?.store?.name || 'your store';

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">Hi, {user?.name || 'there'}</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Today at {storeName}</p>
            </div>

            {isError && <ErrorBanner message={getApiErrorMessage(error)} onRetry={() => refetch()} />}

            {user?.store?.has_pos !== false && (
            <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Point of sale</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Take new orders for {storeName}.</p>
                </div>
                <Button variant="primary" size="lg" onClick={() => navigate('/pos')} icon="ri-shopping-cart-2-line">
                    Open POS
                </Button>
            </Card>
            )}

            <section aria-labelledby="my-orders-heading" className="space-y-3">
                <h3 id="my-orders-heading" className="text-sm font-semibold text-neutral-900 dark:text-white">Orders you took today</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <MetricTile
                        label="Orders"
                        icon="ri-file-list-3-line"
                        isLoading={isLoading}
                        value={data?.mine.order_count ?? 0}
                        hint="Not counting cancelled"
                    />
                    <MetricTile
                        label="Order value"
                        icon="ri-funds-box-line"
                        isLoading={isLoading}
                        value={formatCurrency(data?.mine.revenue, currency)}
                    />
                    <MetricTile
                        label="Still open"
                        icon="ri-time-line"
                        isLoading={isLoading}
                        value={data?.mine.open_orders ?? 0}
                        hint="Not yet completed"
                    />
                </div>
            </section>

            <section aria-labelledby="store-heading" className="space-y-3">
                <h3 id="store-heading" className="text-sm font-semibold text-neutral-900 dark:text-white">Whole store</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MetricTile
                        label="Unpaid orders today"
                        icon="ri-wallet-3-line"
                        isLoading={isLoading}
                        value={data?.unpaid_orders ?? 0}
                        hint="Collect payment before closing"
                        onClick={() => navigate('/orders')}
                    />
                    <MetricTile
                        label="Open orders"
                        icon="ri-restaurant-2-line"
                        isLoading={isLoading}
                        value={data?.live.open_orders ?? 0}
                        hint="Placed and not yet completed"
                    />
                </div>
            </section>
        </div>
    );
};

export default CashierDashboard;

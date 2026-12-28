import { useNavigate } from 'react-router-dom';
import Card from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { useAppSelector } from '../../../app/hooks';
import { getApiErrorMessage } from '../../../utils/api';
import { useStoreDashboard } from '../api/dashboardApi';
import { ErrorBanner, KitchenLoad, SectionTitle } from './StoreDashboardWidgets';

const ChefDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAppSelector((state) => state.auth);
    const { data, isLoading, isError, error, refetch } = useStoreDashboard();
    const storeName = data?.store_name || user?.store?.name || 'your store';

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">Hi, {user?.name?.split(' ')[0] || 'Chef'}</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Kitchen at {storeName}</p>
            </div>

            {isError && <ErrorBanner message={getApiErrorMessage(error)} onRetry={() => refetch()} />}

            {user?.store?.has_kds !== false && (
            <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Kitchen display</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">See live tickets and mark items as they're prepared.</p>
                </div>
                <Button variant="primary" size="lg" onClick={() => navigate('/kds')} icon="ri-restaurant-2-line">
                    Open KDS
                </Button>
            </Card>
            )}

            <Card>
                <SectionTitle title="Kitchen load" subtitle="Items across all open orders. Updates every 30 seconds." />
                <KitchenLoad
                    items={data?.live.items_by_status ?? []}
                    openOrders={data?.live.open_orders ?? 0}
                    isLoading={isLoading}
                />
            </Card>
        </div>
    );
};

export default ChefDashboard;

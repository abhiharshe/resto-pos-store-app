import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAppSelector } from '../../../app/hooks';
import { useHasPermission } from '../../../hooks/usePermission';
import { getBaseURL } from '../../../utils/api';
import Container from '../../../components/shared/Container';
import { Select } from '../../../components/common/Select';
import { useStores } from '../../stores/api/storesApi';
import { LiveTable, TableOccupancy, tableLabel, useLiveTables } from '../api/tablesApi';
import { groupByFloor, occupancyStyle } from '../utils/occupancy';

const ORDER: TableOccupancy[] = ['FREE', 'OCCUPIED', 'RESERVED', 'UNAVAILABLE'];

/** Live floor view: which tables are free, occupied, reserved or billed right now. */
const LiveTables: React.FC = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, accessToken } = useAppSelector((state) => state.auth);
    const isSuperAdmin = user?.role === 'SUPER_ADMIN';
    const canOpenOrders = useHasPermission('orders:manage');
    const { data: stores = [] } = useStores();
    const [pickedStoreId, setPickedStoreId] = useState('');
    const storeId = isSuperAdmin ? (pickedStoreId || stores[0]?.id || '') : (user?.store_id || '');

    const { data: tables = [], isLoading, dataUpdatedAt } = useLiveTables(storeId, { refetchInterval: 15000 });

    // Real-time table updates via WebSocket (15s poll remains as fallback)
    useEffect(() => {
        if (!storeId || !accessToken) return;
        const apiUrl = new URL(getBaseURL(), window.location.origin);
        apiUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${apiUrl.href}ws/pos/${storeId}?token=${encodeURIComponent(accessToken)}`;

        let ws: WebSocket;
        let retry: ReturnType<typeof setTimeout>;
        let closed = false;
        const refresh = () => queryClient.invalidateQueries({ queryKey: ['live-tables'] });

        const connect = () => {
            ws = new WebSocket(wsUrl);
            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (['table_updated', 'new_order', 'order_updated'].includes(data.type)) {
                        refresh();
                    }
                } catch {
                    // ignore malformed frames
                }
            };
            ws.onclose = () => {
                if (!closed) retry = setTimeout(connect, 5000);
            };
        };
        connect();

        return () => {
            closed = true;
            clearTimeout(retry);
            ws.close();
        };
    }, [storeId, accessToken, queryClient]);
    const floors = useMemo(() => groupByFloor(tables), [tables]);
    const [floorId, setFloorId] = useState<string | null>(null);
    const activeFloor = floors.find(f => f.id === floorId) || floors[0];

    const counts = ORDER.map(o => ({ occupancy: o, count: tables.filter(t => t.occupancy === o).length }));

    const open = (t: LiveTable) => {
        if (t.open_order_id && canOpenOrders) navigate(`/orders/${t.open_order_id}`);
    };

    return (
        <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white">Live Tables</h1>
                    <p className="text-sm text-zinc-500">
                        Live updates{dataUpdatedAt ? ` · last ${new Date(dataUpdatedAt).toLocaleTimeString()}` : ''}
                    </p>
                </div>
                {isSuperAdmin && (
                    <div className="w-64">
                        <Select
                            label="Store"
                            options={stores.map(s => ({ label: s.name, value: s.id }))}
                            value={storeId}
                            onChange={(val) => { setPickedStoreId(val as string); setFloorId(null); }}
                        />
                    </div>
                )}
            </div>

            <div className="flex flex-wrap gap-2" aria-label="Summary">
                {counts.map(({ occupancy, count }) => (
                    <span key={occupancy} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm font-medium ${occupancyStyle[occupancy].className}`}>
                        <i className={occupancyStyle[occupancy].icon} aria-hidden="true"></i>
                        {occupancyStyle[occupancy].label}: {count}
                    </span>
                ))}
            </div>

            {isLoading ? (
                <p className="text-sm text-zinc-500 py-12 text-center">Loading tables…</p>
            ) : floors.length === 0 ? (
                <p className="text-sm text-zinc-500 py-12 text-center">No tables are set up for this store yet.</p>
            ) : (
                <>
                    {floors.length > 1 && (
                        <div role="tablist" aria-label="Floors" className="flex gap-1 overflow-x-auto">
                            {floors.map(f => (
                                <button
                                    key={f.id}
                                    role="tab"
                                    aria-selected={f.id === activeFloor?.id}
                                    onClick={() => setFloorId(f.id)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${f.id === activeFloor?.id
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-white border border-zinc-200 text-zinc-600 dark:bg-neutral-800 dark:border-zinc-700 dark:text-zinc-300'}`}
                                >
                                    {f.name}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
                        {activeFloor?.tables.map(t => {
                            const style = occupancyStyle[t.occupancy];
                            const clickable = !!t.open_order_id && canOpenOrders;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => open(t)}
                                    disabled={!clickable}
                                    className={`text-left rounded-2xl border-2 p-4 min-h-28 space-y-1 transition-all ${style.className} ${clickable ? 'hover:shadow-md cursor-pointer' : 'cursor-default'}`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="text-xl font-bold">{tableLabel(t)}</span>
                                        <span className="text-xs">{t.capacity} seats</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                                        <i className={style.icon} aria-hidden="true"></i>
                                        {style.label}
                                        {t.bill_printed && (
                                            <span className="ms-1 inline-flex items-center gap-1 rounded-full bg-white/70 dark:bg-black/30 px-2 text-[11px]">
                                                <i className="ri-bill-line" aria-hidden="true"></i> Billed
                                            </span>
                                        )}
                                    </div>
                                    {t.occupancy === 'OCCUPIED' && (
                                        <div className="text-xs space-y-0.5">
                                            <div>{t.open_order_number} · {t.open_order_status?.replace(/_/g, ' ').toLowerCase()}</div>
                                            <div>
                                                <i className="ri-time-line me-1" aria-hidden="true"></i>{t.elapsed_minutes ?? 0} min
                                                {t.covers ? ` · ${t.covers} guests` : ''}
                                            </div>
                                        </div>
                                    )}
                                    {t.reservation_name && t.occupancy !== 'OCCUPIED' && (
                                        <div className="text-xs">{t.reservation_name} · {t.reservation_time}</div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </>
            )}
        </Container>
    );
};

export default LiveTables;

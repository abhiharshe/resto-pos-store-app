import React, { useState } from 'react';
import moment from 'moment';
import { useAppSelector } from '../../../app/hooks';
import Card from '../../../components/common/Card';
import { useStores } from '../../stores/api/storesApi';
import { useAuditLogs } from '../api/auditApi';

const AuditLogPage: React.FC = () => {
    const user = useAppSelector((s) => s.auth.user);
    const isSuper = user?.role === 'SUPER_ADMIN';
    const { data: stores = [] } = useStores();

    const [storeId, setStoreId] = useState('');
    const [entityType, setEntityType] = useState('');
    const [action, setAction] = useState('');

    const { data: logs = [], isLoading } = useAuditLogs({
        store_id: isSuper ? (storeId || undefined) : (user?.store_id || undefined),
        entity_type: entityType || undefined,
        action: action || undefined,
    });

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Activity & Audit Log</h1>
                    <p className="text-sm text-zinc-500">Read-only history of sensitive actions (refunds, voids, shifts, approvals).</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {isSuper && (
                        <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm">
                            <option value="">All stores</option>
                            {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    )}
                    <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm">
                        <option value="">All entities</option>
                        <option value="Order">Order</option>
                        <option value="Shift">Shift</option>
                        <option value="Approval">Approval</option>
                        <option value="Permission">Permission</option>
                    </select>
                    <input
                        type="text"
                        value={action}
                        onChange={(e) => setAction(e.target.value.toUpperCase())}
                        placeholder="Action filter"
                        className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm w-36"
                    />
                </div>
            </div>

            <Card>
                {isLoading ? (
                    <p className="text-sm text-zinc-500">Loading logs…</p>
                ) : logs.length === 0 ? (
                    <p className="text-sm text-zinc-500">No audit entries found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs uppercase text-zinc-400 border-b border-zinc-200 dark:border-mauve-800">
                                <tr><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Actor</th><th className="py-2 pr-3">Action</th><th className="py-2 pr-3">Entity</th><th className="py-2">Details</th></tr>
                            </thead>
                            <tbody>
                                {logs.map((l) => (
                                    <tr key={l.id} className="border-b border-zinc-100 dark:border-mauve-800/60 last:border-0 align-top">
                                        <td className="py-2 pr-3 whitespace-nowrap text-zinc-500">{l.created_at ? moment(l.created_at).format('DD MMM, h:mm A') : '-'}</td>
                                        <td className="py-2 pr-3 font-medium">{l.actor_name || 'System'}</td>
                                        <td className="py-2 pr-3 font-bold text-indigo-600">{l.action}</td>
                                        <td className="py-2 pr-3 text-xs">{l.entity_type} · {l.entity_id.slice(0, 8)}</td>
                                        <td className="py-2 text-xs text-zinc-500 font-mono">{JSON.stringify(l.after ?? l.before ?? {})}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default AuditLogPage;

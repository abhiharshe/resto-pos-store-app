import { useQuery } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface AuditLogEntry {
    id: string;
    actor_id?: string | null;
    actor_name?: string | null;
    store_id?: string | null;
    entity_type: string;
    entity_id: string;
    action: string;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    created_at?: string | null;
}

export const useAuditLogs = (params: { store_id?: string; entity_type?: string; action?: string }) =>
    useQuery({
        queryKey: ['audit-logs', params],
        queryFn: async () => {
            const { data } = await api.get<AuditLogEntry[]>('/audit-logs/', {
                params: {
                    ...(params.store_id ? { store_id: params.store_id } : {}),
                    ...(params.entity_type ? { entity_type: params.entity_type } : {}),
                    ...(params.action ? { action: params.action } : {}),
                },
            });
            return data;
        },
    });

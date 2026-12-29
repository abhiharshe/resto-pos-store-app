import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface KitchenStation {
    id: string;
    store_id: string;
    name: string;
    is_active: boolean;
    created_at?: string | null;
}

export const useKitchenStations = (storeId?: string) =>
    useQuery({
        queryKey: ['kitchen-stations', storeId || 'mine'],
        queryFn: async () => {
            const { data } = await api.get<KitchenStation[]>('/kitchen/stations', {
                params: storeId ? { store_id: storeId } : undefined,
            });
            return data;
        },
        enabled: storeId !== '',
    });

export const useCreateStation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (body: { store_id: string; name: string }) => {
            const { data } = await api.post<KitchenStation>('/kitchen/stations', body);
            return data;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['kitchen-stations'] }),
    });
};

export const useDeleteStation = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/kitchen/stations/${id}`);
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['kitchen-stations'] }),
    });
};

export const useToggleItemAvailability = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ itemId, is_available }: { itemId: string; is_available: boolean }) => {
            const { data } = await api.patch<{ id: string; is_available: boolean }>(
                `/menu/items/${itemId}/availability`,
                { is_available },
            );
            return data;
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['store-front-menu-items'] });
            qc.invalidateQueries({ queryKey: ['store-front-menus'] });
            qc.invalidateQueries({ queryKey: ['items'] });
        },
    });
};

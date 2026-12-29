import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface Ingredient {
    id: string;
    store_id: string;
    name: string;
    unit: string;
    cost_per_unit: number;
    stock_qty: number;
    reorder_level: number;
    is_low_stock: boolean;
}

export const useIngredients = (storeId?: string, lowStockOnly?: boolean) =>
    useQuery({
        queryKey: ['ingredients', storeId || 'mine', lowStockOnly ?? false],
        queryFn: async () =>
            (await api.get<Ingredient[]>('/inventory/ingredients', {
                params: {
                    ...(storeId ? { store_id: storeId } : {}),
                    ...(lowStockOnly ? { low_stock_only: true } : {}),
                },
            })).data,
    });

export const useCreateIngredient = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (body: { store_id: string; name: string; unit: string; cost_per_unit: number; stock_qty: number; reorder_level: number }) =>
            (await api.post<Ingredient>('/inventory/ingredients', body)).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: ['ingredients'] }),
    });
};

export const useAdjustIngredient = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, delta }: { id: string; delta: number }) =>
            (await api.post<Ingredient>(`/inventory/ingredients/${id}/adjust`, { delta })).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: ['ingredients'] }),
    });
};

export const useDeleteIngredient = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/inventory/ingredients/${id}`);
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['ingredients'] }),
    });
};

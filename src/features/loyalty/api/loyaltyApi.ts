import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface LoyaltyTransaction {
    id: string;
    order_id?: string | null;
    type: 'EARN' | 'REDEEM' | 'ADJUST';
    points: number;
    reason: string;
    created_at?: string | null;
}

export interface LoyaltyAccount {
    id: string;
    customer_id: string;
    points_balance: number;
    lifetime_points: number;
    point_value: number;
    transactions: LoyaltyTransaction[];
}

export const useLoyaltyAccount = (customerId?: string) =>
    useQuery({
        queryKey: ['loyalty', customerId],
        queryFn: async () => (await api.get<LoyaltyAccount>(`/loyalty/customers/${customerId}`)).data,
        enabled: !!customerId,
    });

export const useRedeemPoints = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ customerId, points, reason }: { customerId: string; points: number; reason?: string }) =>
            (await api.post<LoyaltyAccount & { discount_value: number }>(`/loyalty/customers/${customerId}/redeem`, { points, reason })).data,
        onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['loyalty', vars.customerId] }),
    });
};

export const useAdjustPoints = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ customerId, points, reason }: { customerId: string; points: number; reason: string }) =>
            (await api.post<LoyaltyAccount>(`/loyalty/customers/${customerId}/adjust`, { points, reason })).data,
        onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['loyalty', vars.customerId] }),
    });
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';

export type CashMovementType = 'PAY_IN' | 'PAY_OUT';

export interface CashMovement {
    id: string;
    shift_id: string;
    store_id: string;
    type: CashMovementType;
    amount: number;
    reason: string;
    created_by_id?: string | null;
    created_at: string;
}

export interface ShiftTotals {
    cash_sales: number;
    cash_refunds: number;
    cash_net: number;
    card_sales: number;
    card_refunds: number;
    card_net: number;
    online_sales: number;
    online_refunds: number;
    online_net: number;
    total_sales: number;
    total_refunds: number;
    total_net: number;
    pay_ins: number;
    pay_outs: number;
    expected_cash: number;
    payment_count: number;
    order_count: number;
}

export interface Shift {
    id: string;
    store_id: string;
    label?: string | null;
    opened_by_id: string;
    opened_by_name?: string | null;
    opened_at: string;
    opening_float: number;
    closed_by_id?: string | null;
    closed_by_name?: string | null;
    closed_at?: string | null;
    counted_cash?: number | null;
    expected_cash?: number | null;
    variance?: number | null;
    notes?: string | null;
    is_open: boolean;
    movements: CashMovement[];
    totals?: ShiftTotals | null;
}

export interface StoreShiftStatus {
    store_id: string;
    require_open_shift: boolean;
    open_shifts: Shift[];
}

export interface ShiftReport {
    shift: Shift;
    store_name: string;
    void_count: number;
    void_total: number;
    cancelled_count: number;
    cancelled_total: number;
}

export const shiftLabel = (shift: Pick<Shift, 'label' | 'opened_by_name'>) =>
    shift.label || shift.opened_by_name || 'Shift';

export const useShiftStatus = (storeId?: string | null) =>
    useQuery({
        queryKey: ['shift-status', storeId || 'mine'],
        queryFn: async () => {
            const { data } = await api.get<StoreShiftStatus>('/shifts/status', {
                params: storeId ? { store_id: storeId } : undefined,
            });
            return data;
        },
        enabled: storeId !== '',
        refetchInterval: 30_000,
    });

export const useShifts = (storeId?: string, onlyOpen?: boolean) =>
    useQuery({
        queryKey: ['shifts', storeId || 'all', onlyOpen ?? false],
        queryFn: async () => {
            const { data } = await api.get<Shift[]>('/shifts/', {
                params: {
                    ...(storeId ? { store_id: storeId } : {}),
                    ...(onlyOpen ? { only_open: true } : {}),
                },
            });
            return data;
        },
    });

export const useShiftReport = (shiftId: string | null) =>
    useQuery({
        queryKey: ['shift-report', shiftId],
        queryFn: async () => {
            const { data } = await api.get<ShiftReport>(`/shifts/${shiftId}/report`);
            return data;
        },
        enabled: !!shiftId,
    });

const invalidateShifts = (qc: ReturnType<typeof useQueryClient>) => {
    qc.invalidateQueries({ queryKey: ['shifts'] });
    qc.invalidateQueries({ queryKey: ['shift-status'] });
    qc.invalidateQueries({ queryKey: ['shift-report'] });
};

export const useOpenShift = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (body: { store_id: string; opening_float: number; label?: string; notes?: string }) => {
            const { data } = await api.post<Shift>('/shifts/open', body);
            return data;
        },
        onSuccess: () => invalidateShifts(qc),
    });
};

export const useAddCashMovement = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ shiftId, ...body }: { shiftId: string; type: CashMovementType; amount: number; reason: string }) => {
            const { data } = await api.post<Shift>(`/shifts/${shiftId}/cash-movements`, body);
            return data;
        },
        onSuccess: () => invalidateShifts(qc),
    });
};

export const useCloseShift = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ shiftId, ...body }: { shiftId: string; counted_cash: number; notes?: string }) => {
            const { data } = await api.post<Shift>(`/shifts/${shiftId}/close`, body);
            return data;
        },
        onSuccess: () => invalidateShifts(qc),
    });
};

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';
import { Store } from '../../stores/api/storesApi';

export interface OrderItem {
    id: string;
    menu_item_id: string;
    name: string;
    variant_name?: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    status: string;
    station_id?: string | null;
    started_at?: string | null;
    ready_at?: string | null;
    addons: { id: string; addon_id: string; price: number; name: string }[];
    order_deal_id?: string;
    deal_selection_group_id?: string;
}

export interface OrderDeal {
    id: string;
    deal_id: string;
    deal_name: string;
    base_price: number;
    total_price: number;
    items: OrderItem[];
}

/** How the order was taxed; the seller details are filled in when it is billed. */
export interface BillingDetails {
    gst_scheme: 'REGULAR' | 'COMPOSITION' | 'UNREGISTERED';
    prices_include_tax: boolean;
    title?: string;
    declaration?: string | null;
    legal_name?: string;
    store_name?: string;
    address?: string | null;
    phone?: string | null;
    gstin?: string | null;
    fssai_number?: string | null;
    sac_code?: string;
}

export interface OrderTableRef {
    id: string;
    table_number: string;
    name?: string | null;
    floor_id: string;
}

/** "T1 + T2": the tables a dine-in order holds (or held last, once closed). */
export const orderTablesLabel = (order: { tables?: OrderTableRef[] }) =>
    (order.tables || []).map(t => t.name || t.table_number).join(' + ');

export interface Order {
    id: string;
    order_number?: string;
    subtotal?: number;
    sub_total?: number;
    total_amount: number;
    tax_amount: number;
    service_charge: number;
    discount_amount: number;
    cash_received?: number;
    change_amount?: number;
    change?: number;
    applied_coupon_code?: string;
    delivery_charge?: number;
    packaging_charge?: number;
    taxable_value?: number | null;
    cgst_amount?: number | null;
    sgst_amount?: number | null;
    round_off?: number | null;
    invoice_number?: string | null;
    invoice_date?: string | null;
    billing_details?: BillingDetails | null;
    store_id?: string;
    status: string;
    /** Statuses the server will accept next (forward only; CANCELLED while open) */
    allowed_statuses?: string[];
    cancel_reason?: string | null;
    cancelled_by_id?: string | null;
    cancelled_at?: string | null;
    order_type: string;
    payment_method: string;
    payment_status: string;
    created_at: string;
    guest_name?: string;
    guest_phone?: string;
    guest_address?: string;
    customer?: { full_name: string };
    items: OrderItem[];
    deals: OrderDeal[];
    store: Store;
    table_id?: string | null;
    reservation_id?: string | null;
    covers?: number | null;
    tables?: OrderTableRef[];
    payments?: Payment[];
    amount_paid?: number;
    amount_refunded?: number;
    voids?: OrderVoid[];
    balance_due?: number;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'ONLINE';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { CASH: 'Cash', CARD: 'Card', ONLINE: 'UPI / Online' };

/** One tender. For cash, tendered is what the guest handed over. */
export interface PaymentCreate {
    method: PaymentMethod;
    amount: number;
    tendered?: number;
    reference?: string;
}

export interface Payment extends PaymentCreate {
    id: string;
    change?: number | null;
    /** Set on refunds, whose amount is negative */
    refund_reason?: string | null;
    received_by_id?: string | null;
    created_at?: string | null;
}

/** A line that was taken off the order. */
export interface OrderVoid {
    id: string;
    name: string;
    variant_name?: string | null;
    quantity: number;
    amount: number;
    reason: string;
    was_in_kitchen: boolean;
    created_at?: string | null;
}

export interface OrderFilters {
    store_id?: string;
    status?: string;
    order_type?: string;
    payment_method?: string;
    payment_status?: string;
    search?: string;
    start_date?: string;
    end_date?: string;
    table_id?: string;
}

export const useOrders = (filters: OrderFilters, options?: { refetchInterval?: number }) => {
    return useQuery({
        queryKey: ['orders', filters],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (filters.store_id) params.append('store_id', filters.store_id);
            if (filters.status) params.append('status', filters.status);
            if (filters.order_type) params.append('order_type', filters.order_type);
            if (filters.payment_method) params.append('payment_method', filters.payment_method);
            if (filters.payment_status) params.append('payment_status', filters.payment_status);
            if (filters.search) params.append('search', filters.search);
            if (filters.start_date) params.append('start_date', filters.start_date);
            if (filters.end_date) params.append('end_date', filters.end_date);
            if (filters.table_id) params.append('table_id', filters.table_id);

            const { data } = await api.get<Order[]>(`/orders/?${params.toString()}`);
            return data;
        },
        refetchInterval: options?.refetchInterval,
    });
};

export const useOrder = (id: string) => {
    return useQuery({
        queryKey: ['orders', id],
        queryFn: async () => {
            const { data } = await api.get<Order>(`/orders/${id}`);
            return data;
        },
        enabled: !!id,
    });
};

export const useUpdateOrderStatus = () => {
    const queryClient = useQueryClient();
    return useMutation({
        // cancelReason is required by the server when cancelling anything but a draft
        mutationFn: async ({ id, status, cancelReason }: { id: string; status: string; cancelReason?: string }) => {
            const { data } = await api.patch<Order>(`/orders/${id}`, { status, cancel_reason: cancelReason });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
        },
    });
};

/** Gives the order its invoice number the first time and returns it for printing. */
export const useGenerateBill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const { data } = await api.post<Order>(`/orders/${id}/bill`);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
    });
};

/** Take payment for a placed order, in one or more tenders. */
export const useAddPayments = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, payments, shift_id }: { id: string; payments: PaymentCreate[]; shift_id?: string }) => {
            const { data } = await api.post<Order>(`/orders/${id}/payments`, { payments, ...(shift_id ? { shift_id } : {}) });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
            queryClient.invalidateQueries({ queryKey: ['shifts'] });
            queryClient.invalidateQueries({ queryKey: ['shift-status'] });
        },
    });
};

export const useRefundOrder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, ...refund }: { id: string; method: PaymentMethod; amount: number; reason: string; reference?: string; shift_id?: string }) => {
            const { data } = await api.post<Order>(`/orders/${id}/refunds`, refund);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
            queryClient.invalidateQueries({ queryKey: ['shifts'] });
            queryClient.invalidateQueries({ queryKey: ['shift-status'] });
        },
    });
};

/** Take an item, or a whole deal, off an open order. */
export const useVoidLine = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, ...line }: { id: string; order_item_id?: string; order_deal_id?: string; reason: string }) => {
            const { data } = await api.post<Order>(`/orders/${id}/void-line`, line);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
        },
    });
};

export const useDeleteOrder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const { data } = await api.delete(`/orders/${id}`);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
        },
    });
};

export interface OrderCreateData {
    store_id: string;
    order_type: string;
    payment_method: string;
    status: string;
    customer_id?: number;
    guest_name?: string;
    guest_phone?: string;
    guest_address?: string;
    subtotal?: number;
    sub_total?: number;
    tax_amount?: number;
    total_amount?: number;
    cash_received?: number;
    change_amount?: number;
    change?: number;
    items: {
        menu_item_id: string;
        variant_id: string;
        quantity: number;
        addons: { addon_id: string }[];
    }[];
    deals: {
        deal_id: string;
        items: {
            menu_item_id: string;
            variant_id: string;
            quantity: number;
            addons: { addon_id: string }[];
            deal_selection_group_id?: string;
        }[];
    }[];
    coupon_code?: string;
}

export const useCreateOrder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (orderData: OrderCreateData) => {
            const { data } = await api.post<Order>('/orders/', orderData);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
        },
    });
};

/** Move an open dine-in order to free tables (the first is the main table). */
export const useTransferTable = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ orderId, tableId, combinedTableIds = [] }: { orderId: string; tableId: string; combinedTableIds?: string[] }) => {
            const { data } = await api.post<Order>(`/orders/${orderId}/transfer-table`, {
                table_id: tableId,
                combined_table_ids: combinedTableIds,
            });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['live-tables'] });
        },
    });
};

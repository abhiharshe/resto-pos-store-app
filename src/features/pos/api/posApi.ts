import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import api from "../../../utils/api";
import type { PaymentCreate } from "../../orders/api/ordersApi";

export interface SelectedAddon {
    id: string;
    name: string;
    price: number;
    quantity?: number;
}

export interface MenuItemVariant {
    id: string;
    name: string;
    price: number;
    is_serving: boolean;
    store_prices?: { id: string; store_id: string; price: number; is_active?: boolean }[];
}

export interface MenuItemProps {
    id: string;
    category_id: string;
    name: string;
    description?: string;
    variants: MenuItemVariant[];
    is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
    images?: { id: string; image_url: string; menu_item_id: number }[],
    addon_groups?: { id: string; name: string; min_selection: number; max_selection: number; max_quantity_per_addon?: number; addons: { id: string; name: string; price: number }[] }[],
    category?: {
        id: string;
        menu_id: string;
        name: string;
        image_url?: string;
        is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
        menu?: {
            id: string;
            title: string;
            serving_from: string;
            serving_to: string;
            is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
        };
    };
}

export interface MenuCategoryProps {
    id: string;
    menu_id: string;
    name: string;
    image_url?: string;
    is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
    items?: {
        id: string;
        name: string;
        category_id: string;
        description?: string;
        images?: { id: string; image_url: string; menu_item_id: number }[],
        addon_groups?: { id: string; name: string; min_selection: number; max_selection: number; max_quantity_per_addon?: number; addons: { id: string; name: string; price: number }[] }[],
    }[];
}

export interface MenuProps {
    id: string;
    title: string;
    serving_from: string;
    serving_to: string;
    is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
    categories?: MenuCategoryProps[];
}

export interface DealSelectionOption {
    id: string;
    group_id: string;
    menu_item_id: string;
    variant_id: string;
    additional_price: number;
    is_default: boolean;
    menu_item?: MenuItemProps;
    variant?: MenuItemVariant;
}

export interface DealSelectionGroup {
    id: string;
    deal_id: string;
    name: string;
    min_selection: number;
    max_selection: number;
    is_required: boolean;
    options: DealSelectionOption[];
}

export interface Deal {
    id: string;
    title: string;
    description?: string;
    is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
    images: { id: string; image_url: string }[];
    store_prices: { id: string; store_id: string; price: number }[];
    selection_groups: DealSelectionGroup[];
}

export interface OrderItemCreate {
    menu_item_id?: string;
    variant_id?: string;
    quantity: number;
    addons: { addon_id: string }[];
    order_deal_id?: string;
    deal_selection_group_id?: string | number;
    deal_selection_option_id?: string | number;
}

export interface OrderDealCreate {
    deal_id: string;
    quantity: number;
    items: OrderItemCreate[];
}

export interface OrderCreate {
    store_id: string;
    order_type: 'DINE_IN' | 'PICKUP' | 'DELIVERY';
    payment_method: 'CASH' | 'CARD' | 'ONLINE';
    status?: 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
    customer_id?: number | null;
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
    delivery_distance_km?: number;
    items: OrderItemCreate[];
    deals?: OrderDealCreate[];
    coupon_code?: string;
    table_id?: string;
    combined_table_ids?: string[];
    covers?: number;
    shift_id?: string;
    idempotency_key?: string;
    replaces_order_id?: string;
    payments?: PaymentCreate[];
}

export interface OrderResponse {
    id: string;
    order_number?: string;
    store_id: string;
    table_id?: string | null;
    covers?: number | null;
    tables?: { id: string; table_number: string; name?: string | null; floor_id: string }[];
    subtotal?: number;
    sub_total?: number;
    tax_amount?: number;
    total_amount: number;
    cash_received?: number;
    change_amount?: number;
    change?: number;
    status: string;
    order_type: string;
    payment_method: string;
    guest_name?: string;
    guest_phone?: string;
    guest_address?: string;
    items: any[];
    deals?: any[];
}

export interface StoreResponse {
    id: string;
    name: string;
    address?: string;
    phone?: string;
    is_active: boolean;
    is_available?: boolean;
    station_id?: string | null;
}

export const useStoreFrontMenus = () => {
    return useQuery({
        queryKey: ['store-front-menus'],
        queryFn: async () => {
            const { data } = await api.get<MenuProps[]>('store-front/menu/');
            return data;
        },
    });
};

export const useStoreFrontMenuCategories = (params?: { q?: string }) => {
    return useQuery({
        queryKey: ['store-front-menu-categories', params],
        queryFn: async () => {
            const { data } = await api.get<MenuCategoryProps[]>('store-front/menu/categories', { params });
            return data;
        },
    });
};

export const useStoreFrontMenuItems = (params?: { menu_id?: string; category_id?: string; q?: string }) => {
    return useQuery({
        queryKey: ['store-front-menu-items', params],
        queryFn: async () => {
            const { data } = await api.get<MenuItemProps[]>('store-front/menu/items/', { params });
            return data;
        },
    });
};

export const useStoreFrontDeals = (params?: { store_id?: string; q?: string }) => {
    return useQuery({
        queryKey: ['store-front-deals', params],
        queryFn: async () => {
            const { data } = await api.get<Deal[]>('menu/deals/', { params });
            return data;
        },
    });
};

export const useOrders = (params: { store_id: string; status?: string }, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: ['orders', params],
        queryFn: async () => {
            const { data } = await api.get<OrderResponse[]>('orders/', { params });
            return data;
        },
        enabled: options?.enabled ?? !!params.store_id,
    });
};

export interface OrderPreview {
    subtotal: number;
    discount_amount: number;
    packaging_charge: number;
    delivery_charge: number;
    taxable_value: number;
    cgst_amount: number;
    sgst_amount: number;
    tax_amount: number;
    round_off: number;
    total_amount: number;
    gst_scheme: 'REGULAR' | 'COMPOSITION' | 'UNREGISTERED';
    prices_include_tax: boolean;
}

export const useOrderPreview = (order: OrderCreate) => {
    const hasLines = order.items.length > 0 || (order.deals?.length ?? 0) > 0;
    // Name, address and payment mode do not change the price, so they stay out of the key
    const priced: OrderCreate = {
        store_id: order.store_id,
        order_type: order.order_type,
        payment_method: 'CASH',
        items: order.items,
        deals: order.deals,
        delivery_distance_km: order.delivery_distance_km,
        coupon_code: order.coupon_code,
        guest_phone: order.coupon_code ? order.guest_phone : undefined,
    };
    const query = useQuery({
        queryKey: ['order-preview', priced],
        queryFn: async () => {
            const { data } = await api.post<OrderPreview>('orders/preview', priced);
            return data;
        },
        enabled: hasLines && !!order.store_id,
        placeholderData: keepPreviousData,
        retry: false,
        staleTime: 0,
    });
    // An emptied cart must not keep showing the last total
    return { ...query, data: hasLines ? query.data : undefined };
};

export const useCreateOrder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (order: OrderCreate) => {
            const { data } = await api.post<OrderResponse>('orders/', order);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['live-tables'] });
        },
    });
};

export const useStores = () => {
    return useQuery({
        queryKey: ['stores'],
        queryFn: async () => {
            const { data } = await api.get<StoreResponse[]>('stores/');
            return data;
        },
    });
};

export const useUpdateOrderStatus = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ orderId, status, paymentStatus }: { orderId: string; status: string; paymentStatus?: string }) => {
            const { data } = await api.patch<OrderResponse>(`orders/${orderId}`, { status, payment_status: paymentStatus });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
        },
    });
};
export const fetchOrder = async (orderId: string) => {
    const { data } = await api.get<OrderResponse>(`orders/${orderId}`);
    return data;
};

/** More food for an order already placed (e.g. a second round at the same table). */
export const useAddOrderItems = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ orderId, items, deals }: { orderId: string; items: OrderItemCreate[]; deals?: OrderDealCreate[] }) => {
            const { data } = await api.post<OrderResponse>(`orders/${orderId}/items`, { items, deals: deals ?? [] });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['live-tables'] });
        },
    });
};

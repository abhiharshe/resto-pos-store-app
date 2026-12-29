import { useQuery } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface ReportParams {
    store_id?: string;
    start_date?: string;
    end_date?: string;
}

export interface SalesReport {
    start_date: string;
    end_date: string;
    summary: {
        order_count: number;
        gross_revenue: number;
        refunds: number;
        net_revenue: number;
        subtotal: number;
        tax_amount: number;
        discount_amount: number;
        avg_order_value: number;
    };
    by_day: { date: string; order_count: number; revenue: number }[];
    by_hour: { hour: number; order_count: number; revenue: number }[];
    by_order_type: { order_type: string; order_count: number; revenue: number }[];
    by_payment_method: { method: string; count: number; net_amount: number }[];
    by_item: { item_id: string; name: string; quantity: number; revenue: number }[];
    by_category: { category_id: string; name: string; quantity: number; revenue: number }[];
}

export interface TaxReport {
    start_date: string;
    end_date: string;
    summary: {
        order_count: number;
        invoice_count: number;
        taxable_value: number;
        cgst_amount: number;
        sgst_amount: number;
        tax_amount: number;
        round_off: number;
        total_amount: number;
    };
    invoices: {
        invoice_number: string;
        invoice_date: string | null;
        order_number: string | null;
        taxable_value: number;
        cgst_amount: number;
        sgst_amount: number;
        round_off: number;
        total_amount: number;
    }[];
}

export interface DiscountsReport {
    start_date: string;
    end_date: string;
    summary: { discounted_orders: number; total_discount: number };
    by_code: { code: string; uses: number; total_discount: number }[];
}

export interface VoidsReport {
    start_date: string;
    end_date: string;
    summary: {
        void_count: number;
        void_total: number;
        cancelled_count: number;
        cancelled_total: number;
        refund_count: number;
        refund_total: number;
    };
    voids: { id: string; name: string; quantity: number; amount: number; reason: string; was_in_kitchen: boolean; created_at: string | null }[];
    cancellations: { order_id: string; order_number: string | null; total_amount: number; reason: string | null; cancelled_at: string | null }[];
    refunds: { id: string; method: string; amount: number; reason: string | null; created_at: string | null }[];
}

const queryParams = (params: ReportParams) => ({
    ...(params.store_id ? { store_id: params.store_id } : {}),
    ...(params.start_date ? { start_date: params.start_date } : {}),
    ...(params.end_date ? { end_date: params.end_date } : {}),
});

export const useSalesReport = (params: ReportParams) =>
    useQuery({
        queryKey: ['reports', 'sales', params],
        queryFn: async () => (await api.get<SalesReport>('/reports/sales', { params: queryParams(params) })).data,
    });

export const useTaxReport = (params: ReportParams) =>
    useQuery({
        queryKey: ['reports', 'tax', params],
        queryFn: async () => (await api.get<TaxReport>('/reports/tax', { params: queryParams(params) })).data,
    });

export const useDiscountsReport = (params: ReportParams) =>
    useQuery({
        queryKey: ['reports', 'discounts', params],
        queryFn: async () => (await api.get<DiscountsReport>('/reports/discounts', { params: queryParams(params) })).data,
    });

export const useVoidsReport = (params: ReportParams) =>
    useQuery({
        queryKey: ['reports', 'voids', params],
        queryFn: async () => (await api.get<VoidsReport>('/reports/voids', { params: queryParams(params) })).data,
    });

export interface PnlReport {
    start_date: string;
    end_date: string;
    summary: { gross_revenue: number; refunds: number; net_revenue: number; expenses: number; profit: number };
    by_store: { store_id: string; store_name: string; gross_revenue: number; refunds: number; net_revenue: number; expenses: number; profit: number }[];
    expenses_by_type: { type: string; amount: number }[];
}

export const usePnlReport = (params: ReportParams) =>
    useQuery({
        queryKey: ['reports', 'pnl', params],
        queryFn: async () => (await api.get<PnlReport>('/reports/pnl', { params: queryParams(params) })).data,
    });

export const downloadReportCsv = async (kind: 'sales' | 'tax' | 'discounts' | 'voids' | 'pnl', params: ReportParams) => {
    const res = await api.get<Blob>(`/reports/export/${kind}`, {
        params: queryParams(params),
        responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kind}-${params.start_date || 'report'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
};

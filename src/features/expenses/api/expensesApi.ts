import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../utils/api';

export interface ExpenseType {
    id: string;
    title: string;
    store_id: string;
}

export interface Expense {
    id: string;
    title: string;
    description?: string | null;
    expense_date: string;
    amount: number;
    expense_type_id: string;
    store_id: string;
    created_by_id?: string | null;
    created_at?: string | null;
    expense_type?: ExpenseType | null;
}

export interface ExpenseTypeTotal {
    expense_type_id: string;
    title: string;
    total: number;
    count: number;
}

export interface ExpenseSummary {
    total: number;
    count: number;
    by_type: ExpenseTypeTotal[];
}

export interface ExpenseFilters {
    /** Required for super admins; store users always get their own store */
    storeId?: string | null;
    expenseTypeId?: string | null;
    /** Store-local YYYY-MM-DD, inclusive */
    startDate?: string | null;
    endDate?: string | null;
}

export interface ExpenseInput {
    title: string;
    amount: number;
    /** ISO date-time */
    expense_date: string;
    expense_type_id: string;
    description?: string | null;
    store_id?: string | null;
}

const toSearchParams = (filters: ExpenseFilters) => {
    const params = new URLSearchParams();
    if (filters.storeId) params.append('store_id', filters.storeId);
    if (filters.expenseTypeId) params.append('expense_type_id', filters.expenseTypeId);
    if (filters.startDate) params.append('start_date', filters.startDate);
    if (filters.endDate) params.append('end_date', filters.endDate);
    return params;
};

export const useExpenses = (filters: ExpenseFilters, enabled = true) => {
    return useQuery({
        queryKey: ['expenses', 'list', filters],
        queryFn: async () => {
            const params = toSearchParams(filters);
            params.append('limit', '500');
            const { data } = await api.get<Expense[]>(`/expenses/?${params.toString()}`);
            return data;
        },
        enabled,
    });
};

export const useExpenseSummary = (filters: ExpenseFilters, enabled = true) => {
    return useQuery({
        queryKey: ['expenses', 'summary', filters],
        queryFn: async () => {
            const qs = toSearchParams(filters).toString();
            const { data } = await api.get<ExpenseSummary>(`/expenses/summary${qs ? `?${qs}` : ''}`);
            return data;
        },
        enabled,
    });
};

export const useCreateExpense = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: ExpenseInput) => {
            const { data } = await api.post<Expense>('/expenses/', input);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
    });
};

export const useUpdateExpense = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, ...input }: Partial<ExpenseInput> & { id: string }) => {
            const { data } = await api.put<Expense>(`/expenses/${id}`, input);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
    });
};

export const useDeleteExpense = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const { data } = await api.delete<Expense>(`/expenses/${id}`);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
    });
};

// ---- Expense types (per store)

export const useExpenseTypes = (storeId?: string | null, enabled = true) => {
    return useQuery({
        queryKey: ['expense-types', storeId ?? 'own'],
        queryFn: async () => {
            const qs = storeId ? `?store_id=${storeId}` : '';
            const { data } = await api.get<ExpenseType[]>(`/expense-types/${qs}`);
            return data;
        },
        enabled,
    });
};

export const useCreateExpenseType = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: { title: string; store_id?: string | null }) => {
            const { data } = await api.post<ExpenseType>('/expense-types/', input);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense-types'] }),
    });
};

export const useUpdateExpenseType = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, title }: { id: string; title: string }) => {
            const { data } = await api.put<ExpenseType>(`/expense-types/${id}`, { title });
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expense-types'] });
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
        },
    });
};

export const useDeleteExpenseType = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const { data } = await api.delete<ExpenseType>(`/expense-types/${id}`);
            return data;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense-types'] }),
    });
};

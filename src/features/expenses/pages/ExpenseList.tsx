import { useState } from 'react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { ColumnDef } from '@tanstack/react-table';
import Container from '../../../components/shared/Container';
import Card from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { DataTable } from '../../../components/common/DataTable';
import { Select } from '../../../components/common/Select';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { DateRangePicker, type DateRangeValue } from '../../../components/common/DateRangePicker';
import { useAppSelector } from '../../../app/hooks';
import { formatCurrency, formatCurrencySymbol } from '../../../utils/currency';
import { getApiErrorMessage } from '../../../utils/api';
import { useStores } from '../../stores/api/storesApi';
import {
    useDeleteExpense,
    useExpenseSummary,
    useExpenseTypes,
    useExpenses,
    type Expense,
} from '../api/expensesApi';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { ExpenseTypesModal } from '../components/ExpenseTypesModal';

const ExpenseList = () => {
    const { user } = useAppSelector((state) => state.auth);
    const { globalSettings } = useAppSelector((state) => state.settings);
    const currency = formatCurrencySymbol(globalSettings?.currency);
    const isSuperAdmin = user?.role === 'SUPER_ADMIN';

    // Super admins work one store at a time; everyone else is fixed to their own store
    const { data: liveStores = [] } = useStores(); // already excludes deleted stores
    const [pickedStoreId, setPickedStoreId] = useState<string | null>(null);
    // Until a store is picked, a super admin sees the first one
    const storeId = isSuperAdmin ? (pickedStoreId ?? (liveStores[0] ? String(liveStores[0].id) : null)) : null;
    const storeName = isSuperAdmin
        ? liveStores.find((s) => String(s.id) === storeId)?.name
        : user?.store?.name;
    const ready = !isSuperAdmin || !!storeId;

    // Default to this month
    const [range, setRange] = useState<DateRangeValue>({
        startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
        endDate: dayjs().format('YYYY-MM-DD'),
    });
    const [typeId, setTypeId] = useState<string>('');

    const filters = {
        storeId,
        expenseTypeId: typeId || null,
        startDate: range.startDate,
        endDate: range.endDate ?? range.startDate,
    };
    const { data: expenses = [], isLoading, isError, error, refetch } = useExpenses(filters, ready);
    const { data: summary, isLoading: summaryLoading } = useExpenseSummary(filters, ready);
    const { data: types = [] } = useExpenseTypes(storeId, ready);
    const deleteMutation = useDeleteExpense();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Expense | null>(null);
    const [typesOpen, setTypesOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

    const openCreate = () => { setEditing(null); setFormOpen(true); };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            toast.success('Expense deleted');
            setDeleteTarget(null);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        }
    };

    const columns: ColumnDef<Expense>[] = [
        {
            accessorKey: 'expense_date',
            header: 'Date',
            cell: (info) => <span className="tabular-nums whitespace-nowrap">{dayjs(info.getValue() as string).format('D MMM YYYY')}</span>,
        },
        {
            accessorKey: 'title',
            header: 'Expense',
            cell: (info) => (
                <div className="min-w-0">
                    <p className="font-medium text-neutral-900 dark:text-white">{info.row.original.title}</p>
                    {info.row.original.description && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-xs">{info.row.original.description}</p>
                    )}
                </div>
            ),
        },
        {
            id: 'type',
            header: 'Type',
            cell: (info) => (
                <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 dark:bg-neutral-700 text-zinc-800 dark:text-zinc-200">
                    {info.row.original.expense_type?.title ?? '—'}
                </span>
            ),
        },
        {
            accessorKey: 'amount',
            header: 'Amount',
            cell: (info) => (
                <span className="tabular-nums font-semibold text-neutral-900 dark:text-white">
                    {formatCurrency(info.getValue() as number, currency)}
                </span>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: (info) => (
                <div className="flex items-center gap-1">
                    <Button
                        size="sm"
                        variant="ghost"
                        icon="ri-edit-line"
                        aria-label={`Edit ${info.row.original.title}`}
                        onClick={() => { setEditing(info.row.original); setFormOpen(true); }}
                    />
                    <Button
                        size="sm"
                        variant="ghost"
                        icon="ri-delete-bin-line"
                        aria-label={`Delete ${info.row.original.title}`}
                        className="text-red-600 dark:text-red-400"
                        onClick={() => setDeleteTarget(info.row.original)}
                    />
                </div>
            ),
        },
    ];

    return (
        <Container>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h3 className="text-2xl font-semibold text-neutral-900 dark:text-white">Expenses</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        What {storeName || 'the store'} spends, such as rent, utilities and supplies.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setTypesOpen(true)} disabled={!ready} icon="ri-list-settings-line">
                        Manage types
                    </Button>
                    <Button onClick={openCreate} disabled={!ready} icon="ri-add-line">
                        Record expense
                    </Button>
                </div>
            </div>

            <div className="flex flex-wrap items-end gap-4">
                {isSuperAdmin && (
                    <div className="w-64">
                        <Select
                            label="Store"
                            options={liveStores.map((s) => ({ label: s.name, value: String(s.id) }))}
                            value={storeId ?? ''}
                            onChange={(value) => { setPickedStoreId(String(value)); setTypeId(''); }}
                        />
                    </div>
                )}
                <div className="w-72">
                    <DateRangePicker label="Period" placeholder="All dates" value={range} onChange={setRange} />
                </div>
                <div className="w-56">
                    <Select
                        label="Type"
                        options={[{ label: 'All types', value: '' }, ...types.map((t) => ({ label: t.title, value: t.id }))]}
                        value={typeId}
                        onChange={(value) => setTypeId(String(value))}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <Card>
                    <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Total spent</p>
                    {summaryLoading ? (
                        <div className="mt-3 h-8 w-32 rounded bg-zinc-100 dark:bg-neutral-700 animate-pulse" />
                    ) : (
                        <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900 dark:text-white">
                            {formatCurrency(summary?.total, currency)}
                        </p>
                    )}
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{summary?.count ?? 0} expenses</p>
                </Card>
                <Card className="lg:col-span-3">
                    <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">By type</p>
                    {summary && summary.by_type.length > 0 ? (
                        <ul className="flex flex-wrap gap-x-6 gap-y-2">
                            {summary.by_type.map((t) => (
                                <li key={t.expense_type_id} className="text-sm">
                                    <span className="text-zinc-600 dark:text-zinc-300">{t.title}</span>{' '}
                                    <span className="font-semibold tabular-nums text-neutral-900 dark:text-white">{formatCurrency(t.total, currency)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">{summaryLoading ? 'Loading…' : 'Nothing recorded in this period.'}</p>
                    )}
                </Card>
            </div>

            {isError ? (
                <div role="alert" className="flex items-center justify-between gap-4 p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-900/10 dark:text-red-300">
                    <span>{getApiErrorMessage(error)}</span>
                    <button type="button" onClick={() => refetch()} className="font-semibold underline underline-offset-2">Retry</button>
                </div>
            ) : !isLoading && expenses.length === 0 ? (
                <Card className="py-12 flex flex-col items-center text-center gap-3">
                    <i className="ri-wallet-3-line text-4xl text-zinc-400" aria-hidden="true" />
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">No expenses in this period.</p>
                    {ready && <Button onClick={openCreate} icon="ri-add-line">Record expense</Button>}
                </Card>
            ) : (
                <div className="border border-mauve-200 dark:border-zinc-700 rounded-lg">
                    <DataTable data={expenses} columns={columns} isLoading={isLoading || !ready} />
                </div>
            )}

            <ExpenseFormModal
                isOpen={formOpen}
                onClose={() => setFormOpen(false)}
                expense={editing}
                storeId={storeId}
                onManageTypes={() => { setFormOpen(false); setTypesOpen(true); }}
            />
            <ExpenseTypesModal
                isOpen={typesOpen}
                onClose={() => setTypesOpen(false)}
                storeId={storeId}
                storeName={storeName}
            />
            <ConfirmDialog
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete expense"
                description={deleteTarget ? `Delete "${deleteTarget.title}" (${formatCurrency(deleteTarget.amount, currency)})? It will no longer count in totals.` : ''}
                variant="danger"
                confirmText="Delete"
                isLoading={deleteMutation.isPending}
            />
        </Container>
    );
};

export default ExpenseList;

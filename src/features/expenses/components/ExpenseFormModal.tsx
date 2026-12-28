import { useFormik } from 'formik';
import * as Yup from 'yup';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Input } from '../../../components/common/Input';
import { Select } from '../../../components/common/Select';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { useCreateExpense, useExpenseTypes, useUpdateExpense, type Expense } from '../api/expensesApi';

interface ExpenseFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    /** Edit this expense; create a new one when null */
    expense: Expense | null;
    /** Store to record against (super admins); store users always use their own */
    storeId?: string | null;
    onManageTypes: () => void;
}

const schema = Yup.object({
    title: Yup.string().trim().max(255, 'Keep it under 255 characters').required('Enter what the expense was for'),
    amount: Yup.number()
        .typeError('Enter an amount')
        .moreThan(0, 'Amount must be more than 0')
        .max(9999999999.99, 'Amount is too large')
        .required('Enter an amount'),
    expense_date: Yup.string().required('Pick the date'),
    expense_type_id: Yup.string().required('Pick a type'),
    description: Yup.string().nullable(),
});

export const ExpenseFormModal = ({ isOpen, onClose, expense, storeId, onManageTypes }: ExpenseFormModalProps) => {
    const typeStoreId = expense?.store_id ?? storeId;
    const { data: types = [], isLoading: typesLoading } = useExpenseTypes(typeStoreId, isOpen);
    const createMutation = useCreateExpense();
    const updateMutation = useUpdateExpense();

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            title: expense?.title ?? '',
            amount: expense?.amount?.toString() ?? '',
            expense_date: expense ? dayjs(expense.expense_date).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
            expense_type_id: expense?.expense_type_id ?? '',
            description: expense?.description ?? '',
        },
        validationSchema: schema,
        onSubmit: async (values) => {
            // A date, stored at local noon so it stays on the same calendar day in nearby time zones
            const payload = {
                title: values.title.trim(),
                amount: Number(values.amount),
                expense_date: dayjs(values.expense_date).hour(12).toISOString(),
                expense_type_id: values.expense_type_id,
                description: values.description?.trim() || null,
            };
            try {
                if (expense) {
                    await updateMutation.mutateAsync({ id: expense.id, ...payload });
                    toast.success('Expense updated');
                } else {
                    await createMutation.mutateAsync({ ...payload, store_id: storeId ?? null });
                    toast.success('Expense recorded');
                }
                onClose();
            } catch (err) {
                toast.error(getApiErrorMessage(err));
            }
        },
    });

    // A type deleted after the expense was recorded is still shown for that expense
    const options = types.map((t) => ({ label: t.title, value: t.id }));
    if (expense?.expense_type && !types.some((t) => t.id === expense.expense_type_id)) {
        options.push({ label: `${expense.expense_type.title} (deleted)`, value: expense.expense_type_id });
    }

    const fieldError = (name: keyof typeof formik.values) =>
        formik.touched[name] && formik.errors[name] ? String(formik.errors[name]) : undefined;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={expense ? 'Edit expense' : 'Record expense'} size="lg">
            <form onSubmit={formik.handleSubmit} className="space-y-4" noValidate>
                <Input
                    label="What was it for?"
                    placeholder="e.g. March rent"
                    {...formik.getFieldProps('title')}
                    error={fieldError('title')}
                    required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label="Amount"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        {...formik.getFieldProps('amount')}
                        error={fieldError('amount')}
                        required
                    />
                    <Input
                        label="Date"
                        type="date"
                        max={dayjs().format('YYYY-MM-DD')}
                        {...formik.getFieldProps('expense_date')}
                        error={fieldError('expense_date')}
                        required
                    />
                </div>
                <div>
                    <Select
                        label="Type"
                        placeholder={typesLoading ? 'Loading types…' : 'Pick a type'}
                        options={options}
                        value={formik.values.expense_type_id}
                        onChange={(value) => {
                            formik.setFieldValue('expense_type_id', value);
                            formik.setFieldTouched('expense_type_id', true, false);
                        }}
                        error={fieldError('expense_type_id')}
                        required
                    />
                    {!typesLoading && types.length === 0 && (
                        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            This store has no expense types yet.{' '}
                            <button type="button" className="font-semibold underline underline-offset-2" onClick={onManageTypes}>
                                Add one
                            </button>
                        </p>
                    )}
                </div>
                <div>
                    <label htmlFor="expense-notes" className="block text-sm font-medium text-neutral-700 dark:text-zinc-300 mb-1">
                        Notes <span className="text-zinc-500 font-normal">(optional)</span>
                    </label>
                    <textarea
                        id="expense-notes"
                        rows={3}
                        className="w-full rounded-md border border-mauve-200 dark:border-zinc-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-mauve-500"
                        {...formik.getFieldProps('description')}
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                    <Button type="submit" isLoading={formik.isSubmitting}>
                        {expense ? 'Save changes' : 'Record expense'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

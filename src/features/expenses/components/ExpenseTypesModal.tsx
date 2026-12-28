import { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../../components/common/Modal';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import {
    useCreateExpenseType,
    useDeleteExpenseType,
    useExpenseTypes,
    useUpdateExpenseType,
    type ExpenseType,
} from '../api/expensesApi';

interface ExpenseTypesModalProps {
    isOpen: boolean;
    onClose: () => void;
    /** Store whose types to manage (super admins); store users always manage their own */
    storeId?: string | null;
    storeName?: string;
}

export const ExpenseTypesModal = ({ isOpen, onClose, storeId, storeName }: ExpenseTypesModalProps) => {
    const { data: types = [], isLoading } = useExpenseTypes(storeId, isOpen);
    const createMutation = useCreateExpenseType();
    const updateMutation = useUpdateExpenseType();
    const deleteMutation = useDeleteExpenseType();

    const [newTitle, setNewTitle] = useState('');
    const [editing, setEditing] = useState<{ id: string; title: string } | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const add = async (e: React.FormEvent) => {
        e.preventDefault();
        const title = newTitle.trim();
        if (!title) return;
        try {
            await createMutation.mutateAsync({ title, store_id: storeId ?? null });
            setNewTitle('');
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        }
    };

    const rename = async () => {
        if (!editing) return;
        const title = editing.title.trim();
        if (!title) return;
        try {
            await updateMutation.mutateAsync({ id: editing.id, title });
            setEditing(null);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        }
    };

    const remove = async (type: ExpenseType) => {
        try {
            await deleteMutation.mutateAsync(type.id);
            setConfirmDeleteId(null);
            toast.success(`"${type.title}" removed`);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={storeName ? `Expense types · ${storeName}` : 'Expense types'} size="lg">
            <div className="space-y-4">
                <form onSubmit={add} className="flex items-end gap-2">
                    <div className="flex-1">
                        <Input
                            label="New type"
                            placeholder="e.g. Rent, Utilities, Supplies"
                            value={newTitle}
                            maxLength={255}
                            onChange={(e) => setNewTitle(e.target.value)}
                        />
                    </div>
                    <Button type="submit" isLoading={createMutation.isPending} disabled={!newTitle.trim()} icon="ri-add-line">
                        Add
                    </Button>
                </form>

                {isLoading ? (
                    <p role="status" className="text-sm text-zinc-500">Loading types…</p>
                ) : types.length === 0 ? (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">No types yet. Add the kinds of costs this store pays, such as rent or utilities.</p>
                ) : (
                    <ul className="divide-y divide-zinc-100 dark:divide-neutral-700 border border-zinc-100 dark:border-neutral-700 rounded-lg">
                        {types.map((type) => (
                            <li key={type.id} className="flex items-center gap-2 px-3 py-2 min-h-12">
                                {editing?.id === type.id ? (
                                    <>
                                        <input
                                            aria-label={`Rename ${type.title}`}
                                            className="flex-1 rounded-md border border-mauve-200 dark:border-zinc-700 bg-white dark:bg-neutral-900 px-2 py-1 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-mauve-500"
                                            value={editing.title}
                                            maxLength={255}
                                            autoFocus
                                            onChange={(e) => setEditing({ id: type.id, title: e.target.value })}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') { e.preventDefault(); rename(); }
                                                if (e.key === 'Escape') { e.stopPropagation(); setEditing(null); }
                                            }}
                                        />
                                        <Button size="sm" onClick={rename} isLoading={updateMutation.isPending}>Save</Button>
                                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                                    </>
                                ) : confirmDeleteId === type.id ? (
                                    <>
                                        <span className="flex-1 text-sm text-neutral-900 dark:text-white">
                                            Remove "{type.title}"? Past expenses keep it.
                                        </span>
                                        <Button size="sm" variant="danger" onClick={() => remove(type)} isLoading={deleteMutation.isPending}>Remove</Button>
                                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>Keep</Button>
                                    </>
                                ) : (
                                    <>
                                        <span className="flex-1 text-sm text-neutral-900 dark:text-white">{type.title}</span>
                                        <Button size="sm" variant="ghost" aria-label={`Rename ${type.title}`} icon="ri-edit-line" onClick={() => setEditing({ id: type.id, title: type.title })} />
                                        <Button size="sm" variant="ghost" aria-label={`Remove ${type.title}`} icon="ri-delete-bin-line" onClick={() => setConfirmDeleteId(type.id)} />
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                <div className="flex justify-end">
                    <Button variant="outline" onClick={onClose}>Done</Button>
                </div>
            </div>
        </Modal>
    );
};

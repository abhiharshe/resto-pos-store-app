import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../../app/hooks';
import { Button } from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { useStores } from '../../stores/api/storesApi';
import { useAdjustIngredient, useCreateIngredient, useDeleteIngredient, useIngredients } from '../api/inventoryApi';

const inputClass = 'w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm';

const InventoryPage: React.FC = () => {
    const user = useAppSelector((s) => s.auth.user);
    const isSuper = user?.role === 'SUPER_ADMIN';
    const { data: stores = [] } = useStores();
    const [selectedStore, setSelectedStore] = useState('');
    const storeId = isSuper ? (selectedStore || stores[0]?.id || '') : (user?.store_id || '');
    const [lowOnly, setLowOnly] = useState(false);

    const { data: ingredients = [] } = useIngredients(storeId || undefined, lowOnly);
    const createIng = useCreateIngredient();
    const adjustIng = useAdjustIngredient();
    const deleteIng = useDeleteIngredient();

    const [name, setName] = useState('');
    const [unit, setUnit] = useState('g');
    const [cost, setCost] = useState('0');
    const [stock, setStock] = useState('0');
    const [reorder, setReorder] = useState('0');

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!storeId || !name.trim()) return;
        try {
            await createIng.mutateAsync({
                store_id: storeId,
                name: name.trim(),
                unit,
                cost_per_unit: parseFloat(cost) || 0,
                stock_qty: parseFloat(stock) || 0,
                reorder_level: parseFloat(reorder) || 0,
            });
            setName('');
            setCost('0');
            setStock('0');
            setReorder('0');
            toast.success('Ingredient added');
        } catch {
            toast.error('Could not add ingredient');
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Inventory</h1>
                    <p className="text-sm text-zinc-500">Track ingredient stock, low-stock alerts, and unit costs (auto-deducted on order completion).</p>
                </div>
                <div className="flex items-center gap-3">
                    {isSuper && stores.length > 0 && (
                        <select value={storeId} onChange={(e) => setSelectedStore(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm">
                            {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    )}
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
                        Low stock only
                    </label>
                </div>
            </div>

            <Card>
                <form onSubmit={handleAdd} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                    <div><label className="text-xs text-zinc-500 block mb-1">Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Cheese" className={inputClass} /></div>
                    <div><label className="text-xs text-zinc-500 block mb-1">Unit</label><input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="g / kg / ml" className={inputClass} /></div>
                    <div><label className="text-xs text-zinc-500 block mb-1">Cost / unit</label><input type="number" step="0.01" min={0} value={cost} onChange={(e) => setCost(e.target.value)} className={inputClass} /></div>
                    <div><label className="text-xs text-zinc-500 block mb-1">Opening stock</label><input type="number" step="0.001" value={stock} onChange={(e) => setStock(e.target.value)} className={inputClass} /></div>
                    <div><label className="text-xs text-zinc-500 block mb-1">Reorder level</label><input type="number" step="0.001" min={0} value={reorder} onChange={(e) => setReorder(e.target.value)} className={inputClass} /></div>
                    <Button type="submit" isLoading={createIng.isPending}>Add</Button>
                </form>
            </Card>

            <Card>
                {ingredients.length === 0 ? (
                    <p className="text-sm text-zinc-500">No ingredients found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs uppercase text-zinc-400 border-b border-zinc-200 dark:border-mauve-800">
                                <tr><th className="py-2">Ingredient</th><th className="text-right">Cost / unit</th><th className="text-right">Stock</th><th className="text-right">Reorder</th><th className="text-right">Actions</th></tr>
                            </thead>
                            <tbody>
                                {ingredients.map((i) => (
                                    <tr key={i.id} className="border-b border-zinc-100 dark:border-mauve-800/60 last:border-0">
                                        <td className="py-2 font-semibold">
                                            {i.name}
                                            {i.is_low_stock && <span className="ml-2 px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-red-100 text-red-700">Low</span>}
                                        </td>
                                        <td className="text-right">{i.cost_per_unit.toFixed(2)} / {i.unit}</td>
                                        <td className="text-right font-bold">{i.stock_qty} {i.unit}</td>
                                        <td className="text-right text-zinc-500">{i.reorder_level} {i.unit}</td>
                                        <td className="text-right space-x-2">
                                            <button type="button" onClick={() => adjustIng.mutate({ id: i.id, delta: 10 })} className="text-xs font-semibold text-emerald-600 hover:underline">+10</button>
                                            <button type="button" onClick={() => adjustIng.mutate({ id: i.id, delta: -10 })} className="text-xs font-semibold text-amber-600 hover:underline">-10</button>
                                            <button type="button" onClick={() => deleteIng.mutate(i.id)} className="text-xs font-semibold text-red-500 hover:underline">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default InventoryPage;

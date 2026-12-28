import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { LiveTable, tableLabel, useLiveTables } from '../api/tablesApi';
import { groupByFloor, occupancyStyle } from '../utils/occupancy';

export interface TableChoice {
    tableId: string;
    combinedTableIds: string[];
    label: string;
    covers: number | null;
}

interface TablePickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    storeId?: string | null;
    /** seat: choose tables for a new order; move: move `currentOrderId` to free tables */
    mode: 'seat' | 'move';
    currentOrderId?: string | null;
    initial?: { tableId: string | null; combinedTableIds?: string[]; covers?: number | null };
    onConfirm: (choice: TableChoice) => void;
    /** seat mode: a table that already has an open order was tapped */
    onOpenOrder?: (table: LiveTable) => void;
    isSaving?: boolean;
}

const TablePickerModal: React.FC<TablePickerModalProps> = ({
    isOpen, onClose, storeId, mode, currentOrderId, initial, onConfirm, onOpenOrder, isSaving,
}) => {
    const { data: tables = [], isLoading } = useLiveTables(isOpen ? storeId : null, { refetchInterval: 10000 });
    const floors = useMemo(() => groupByFloor(tables), [tables]);
    const [floorId, setFloorId] = useState<string | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const [covers, setCovers] = useState<string>('');

    useEffect(() => {
        if (!isOpen) return;
        setSelected(initial?.tableId ? [initial.tableId, ...(initial.combinedTableIds || [])] : []);
        setCovers(initial?.covers ? String(initial.covers) : '');
        setFloorId(null);
        // Only when the dialog opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const activeFloor = floors.find(f => f.id === floorId) || floors[0];
    const heldByThisOrder = (t: LiveTable) => !!currentOrderId && t.open_order_id === currentOrderId;

    const toggle = (t: LiveTable) => {
        if (t.occupancy === 'UNAVAILABLE') return;
        if (t.occupancy === 'OCCUPIED' && !heldByThisOrder(t)) {
            if (mode === 'seat') onOpenOrder?.(t);
            return;
        }
        setSelected(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id]);
    };

    const confirm = () => {
        if (selected.length === 0) return;
        const byId = new Map(tables.map(t => [t.id, t]));
        onConfirm({
            tableId: selected[0],
            combinedTableIds: selected.slice(1),
            label: selected.map(id => byId.get(id)).filter(Boolean).map(t => tableLabel(t!)).join(' + '),
            covers: covers ? Math.max(1, parseInt(covers, 10) || 1) : null,
        });
    };

    const capacity = tables.filter(t => selected.includes(t.id)).reduce((sum, t) => sum + t.capacity, 0);

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="2xl" title={mode === 'seat' ? 'Choose a table' : 'Move to another table'}>
            <div className="space-y-4">
                {isLoading ? (
                    <p className="text-sm text-gray-500 py-8 text-center">Loading tables…</p>
                ) : floors.length === 0 ? (
                    <p className="text-sm text-gray-500 py-8 text-center">This store has no tables set up.</p>
                ) : (
                    <>
                        {floors.length > 1 && (
                            <div role="tablist" aria-label="Floors" className="flex gap-1 overflow-x-auto">
                                {floors.map(f => (
                                    <button
                                        key={f.id}
                                        role="tab"
                                        aria-selected={f.id === activeFloor?.id}
                                        onClick={() => setFloorId(f.id)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${f.id === activeFloor?.id
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-gray-300'}`}
                                    >
                                        {f.name}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[50vh] overflow-y-auto">
                            {activeFloor?.tables.map(t => {
                                const position = selected.indexOf(t.id);
                                const mine = heldByThisOrder(t);
                                const style = occupancyStyle[mine ? 'FREE' : t.occupancy];
                                const blocked = t.occupancy === 'UNAVAILABLE' || (t.occupancy === 'OCCUPIED' && !mine && mode === 'move');
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => toggle(t)}
                                        disabled={blocked}
                                        aria-pressed={position >= 0}
                                        className={`relative text-left rounded-xl border-2 p-2.5 transition-all disabled:cursor-not-allowed disabled:opacity-60 ${style.className} ${position >= 0 ? 'ring-2 ring-indigo-600 ring-offset-1 dark:ring-offset-neutral-900' : ''}`}
                                    >
                                        {position >= 0 && (
                                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                                                {position + 1}
                                            </span>
                                        )}
                                        <span className="block text-base font-bold">{tableLabel(t)}</span>
                                        <span className="block text-[11px]">{t.capacity} seats</span>
                                        <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold">
                                            <i className={style.icon} aria-hidden="true"></i>
                                            {mine ? 'This order' : style.label}
                                        </span>
                                        {t.occupancy === 'OCCUPIED' && !mine && (
                                            <span className="block text-[11px] truncate">
                                                {t.open_order_number} · {t.elapsed_minutes ?? 0} min{t.bill_printed ? ' · billed' : ''}
                                            </span>
                                        )}
                                        {t.reservation_name && t.occupancy !== 'OCCUPIED' && (
                                            <span className="block text-[11px] truncate">{t.reservation_name} {t.reservation_time}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="text-xs text-gray-500">
                            {mode === 'seat'
                                ? 'Tap a table to select it; tap more to join tables (the first is the main table). Tapping an occupied table opens its order.'
                                : 'Only free tables can be chosen. Tap more than one to join tables.'}
                        </p>
                    </>
                )}

                <div className="flex flex-wrap items-end justify-between gap-3 pt-2 border-t dark:border-gray-700">
                    {mode === 'seat' ? (
                        <label className="text-sm text-gray-600 dark:text-gray-300">
                            Guests
                            <input
                                type="number"
                                min={1}
                                inputMode="numeric"
                                value={covers}
                                onChange={e => setCovers(e.target.value)}
                                className="ml-2 w-20 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-neutral-800 px-2 py-1"
                            />
                            {capacity > 0 && <span className="ml-2 text-xs text-gray-500">{capacity} seats selected</span>}
                        </label>
                    ) : <span />}
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={onClose}>Cancel</Button>
                        <Button onClick={confirm} disabled={selected.length === 0 || isSaving}>
                            {mode === 'seat' ? 'Use table' : 'Move order'}{selected.length > 1 ? 's' : ''}
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default TablePickerModal;

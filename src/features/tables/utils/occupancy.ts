import { LiveTable, TableOccupancy } from '../api/tablesApi';

// Colour is never the only signal: every state also has an icon and a word
export const occupancyStyle: Record<TableOccupancy, { label: string; icon: string; className: string }> = {
    FREE: { label: 'Free', icon: 'ri-checkbox-blank-circle-line', className: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' },
    OCCUPIED: { label: 'Occupied', icon: 'ri-restaurant-line', className: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300' },
    RESERVED: { label: 'Reserved', icon: 'ri-calendar-check-line', className: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300' },
    UNAVAILABLE: { label: 'Not in service', icon: 'ri-forbid-line', className: 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-neutral-800 dark:text-zinc-500' },
};

export const groupByFloor = (tables: LiveTable[]) => {
    const floors: { id: string; name: string; tables: LiveTable[] }[] = [];
    tables.forEach(t => {
        let floor = floors.find(f => f.id === t.floor_id);
        if (!floor) {
            floor = { id: t.floor_id, name: t.floor_name, tables: [] };
            floors.push(floor);
        }
        floor.tables.push(t);
    });
    return floors;
};

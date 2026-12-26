import React, { useState, useRef, useEffect, useId } from 'react';

interface Option {
    label: string;
    value: string | number;
}

interface DropdownProps {
    label?: string;
    placeholder?: string;
    options: Option[];
    value?: string | number | (string | number)[];
    onChange: (value: any) => void;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    multiple?: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
    label,
    placeholder = 'Dropdown an option',
    options,
    value,
    onChange,
    error,
    required,
    disabled,
    multiple = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const baseId = useId();
    const labelId = `${baseId}-label`;
    const listboxId = `${baseId}-listbox`;
    const errorId = `${baseId}-error`;

    const close = (returnFocus = false) => {
        setIsOpen(false);
        setSearchTerm('');
        if (returnFocus) triggerRef.current?.focus();
    };

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            setIsOpen(true);
        } else if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            close();
        }
    };

    // Escape / arrow navigation inside the open panel (search box + options).
    const handlePanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close(true);
            return;
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const items = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')
        );
        if (items.length === 0) return;
        e.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = e.key === 'ArrowDown'
            ? Math.min(index + 1, items.length - 1)
            : index <= 0 ? -1 : index - 1;
        if (next === -1) {
            e.currentTarget.querySelector<HTMLInputElement>('input')?.focus();
        } else {
            items[next].focus();
        }
    };

    const isDropdowned = (val: string | number) => {
        if (multiple && Array.isArray(value)) {
            return value.includes(val);
        }
        return value === val;
    };

    const selectedOptions = multiple && Array.isArray(value)
        ? options.filter(opt => value.includes(opt.value))
        : options.filter(opt => opt.value === value);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredOptions = options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDropdown = (option: Option) => {
        if (multiple) {
            const currentValues = Array.isArray(value) ? value : [];
            const newValues = isDropdowned(option.value)
                ? currentValues.filter(v => v !== option.value)
                : [...currentValues, option.value];
            onChange(newValues);
        } else {
            onChange(option.value);
            close(true);
        }
        setSearchTerm('');
    };

    const removeOption = (val: string | number, e: React.MouseEvent) => {
        e.stopPropagation();
        if (multiple && Array.isArray(value)) {
            onChange(value.filter(v => v !== val));
        }
    };

    return (
        <div className="flex flex-col gap-1.5 w-full" ref={wrapperRef}>
            {label && (
                <label id={labelId} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    {label} {required && <span className="text-red-500" aria-hidden="true">*</span>}
                </label>
            )}
            <div className="relative">
                <div
                    ref={triggerRef}
                    role="combobox"
                    tabIndex={disabled ? -1 : 0}
                    aria-haspopup="listbox"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? listboxId : undefined}
                    aria-labelledby={label ? labelId : undefined}
                    aria-label={label ? undefined : placeholder}
                    aria-required={required || undefined}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    aria-disabled={disabled || undefined}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                    onKeyDown={handleTriggerKeyDown}
                    className={`
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:border-indigo-500
                        w-full min-h-[40px] px-3 py-1.5 flex flex-wrap gap-1.5 items-center justify-between text-left
                        bg-white dark:bg-neutral-800 border rounded-lg transition-all
                        ${error ? 'border-red-500' : 'border-mauve-200 dark:border-zinc-700'}
                        ${isOpen ? 'ring-2 ring-indigo-500/20 border-indigo-500' : ''}
                        ${disabled ? 'opacity-50 cursor-not-allowed bg-neutral-50 dark:bg-mauve-900' : 'cursor-pointer'}
                    `}
                >
                    <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
                        {selectedOptions.length > 0 ? (
                            selectedOptions.map(opt => (
                                <span
                                    key={opt.value}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-xs font-medium border border-indigo-100 dark:border-indigo-800/50"
                                >
                                    {opt.label}
                                    {multiple && (
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            aria-label={`Remove ${opt.label}`}
                                            onClick={(e) => removeOption(opt.value, e)}
                                            className="hover:text-indigo-800 dark:hover:text-indigo-200"
                                        >
                                            <i className="ri-close-line" />
                                        </button>
                                    )}
                                </span>
                            ))
                        ) : (
                            <span className="text-zinc-500 dark:text-zinc-400 truncate">{placeholder}</span>
                        )}
                    </div>
                    <i aria-hidden="true" className={`ri-arrow-down-s-line transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                </div>

                {isOpen && (
                    <div onKeyDown={handlePanelKeyDown} className="absolute z-50 w-full mt-1 bg-white dark:bg-neutral-800 border border-mauve-200 dark:border-zinc-700 rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-2 border-b border-zinc-100 dark:border-zinc-700">
                            <div className="relative">
                                <i aria-hidden="true" className="ri-search-line absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-sm" />
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Search..."
                                    aria-label="Search options"
                                    className="w-full h-8 pl-8 pr-3 text-sm bg-neutral-50 dark:bg-mauve-900 border-none rounded-md focus:outline-none focus:ring-0"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                        </div>
                        <div id={listboxId} role="listbox" aria-multiselectable={multiple || undefined} aria-labelledby={label ? labelId : undefined} className="max-h-60 overflow-auto p-1 text-base sm:text-sm">
                            {filteredOptions.length > 0 ? (
                                filteredOptions.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="option"
                                        aria-selected={isDropdowned(option.value)}
                                        onClick={() => handleDropdown(option)}
                                        className={`
                                            w-full px-3 py-2 text-sm text-left rounded-md transition-colors flex items-center justify-between focus:outline-none focus-visible:bg-neutral-100 dark:focus-visible:bg-neutral-700
                                            ${isDropdowned(option.value)
                                                ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-medium'
                                                : 'text-zinc-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-neutral-900/50'}
                                        `}
                                    >
                                        <span>{option.label}</span>
                                        {isDropdowned(option.value) && <i className="ri-check-line" aria-hidden="true" />}
                                    </button>
                                ))
                            ) : (
                                <div className="px-3 py-4 text-sm text-center text-zinc-500">
                                    No results found
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
            {error && (
                <span id={errorId} role="alert" className="text-xs text-red-600 dark:text-red-400 mt-1">{error}</span>
            )}
        </div>
    );
};

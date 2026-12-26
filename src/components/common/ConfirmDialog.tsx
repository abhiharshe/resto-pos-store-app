import React, { useId, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './Button';
import IconButton from './IconButton';
import { useDialogBehavior } from '../../hooks/useDialogBehavior';

export type ConfirmDialogVariant = 'info' | 'success' | 'warning' | 'danger';

interface ConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: ConfirmDialogVariant;
    isLoading?: boolean;
}

const variantStyles: Record<ConfirmDialogVariant, {
    icon: string;
    iconBg: string;
    iconColor: string;
    confirmButtonVariant: 'primary' | 'danger';
    accentColor: string;
}> = {
    info: {
        icon: 'ri-information-line',
        iconBg: 'bg-blue-50 dark:bg-blue-900/20',
        iconColor: 'text-blue-600 dark:text-blue-400',
        confirmButtonVariant: 'primary',
        accentColor: 'border-blue-500'
    },
    success: {
        icon: 'ri-checkbox-circle-line',
        iconBg: 'bg-green-50 dark:bg-green-900/20',
        iconColor: 'text-green-600 dark:text-green-400',
        confirmButtonVariant: 'primary',
        accentColor: 'border-green-500'
    },
    warning: {
        icon: 'ri-error-warning-line',
        iconBg: 'bg-amber-50 dark:bg-amber-900/20',
        iconColor: 'text-amber-600 dark:text-amber-400',
        confirmButtonVariant: 'primary',
        accentColor: 'border-amber-500'
    },
    danger: {
        icon: 'ri-error-warning-fill',
        iconBg: 'bg-red-50 dark:bg-red-900/20',
        iconColor: 'text-red-500 dark:text-red-400',
        confirmButtonVariant: 'danger',
        accentColor: 'border-red-500'
    }
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = 'Apply',
    cancelText = 'Cancel',
    variant = 'info',
    isLoading = false
}) => {
    const style = variantStyles[variant];
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descriptionId = useId();
    // Escape should not dismiss while the action is in flight.
    useDialogBehavior(isOpen, isLoading ? () => { } : onClose, dialogRef);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={isLoading ? undefined : onClose}
                        aria-hidden="true"
                        className="absolute inset-0 bg-slate-400/30 dark:bg-slate-900/30 backdrop-blur-sm"
                    />

                    {/* Dialog Content */}
                    <motion.div
                        ref={dialogRef}
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={descriptionId}
                        tabIndex={-1}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className={`relative w-full max-w-md bg-white dark:bg-mauve-900 rounded-2xl shadow-2xl overflow-hidden border border-zinc-100 dark:border-mauve-800 border-t-4 ${style.accentColor} focus:outline-none`}
                    >
                        <div className="p-6">
                            <div className="flex items-start gap-4">
                                {/* Icon */}
                                <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${style.iconBg} ${style.iconColor}`}>
                                    <i className={`${style.icon} text-2xl`} aria-hidden="true"></i>
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h3 id={titleId} className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
                                        {title}
                                    </h3>
                                    <p id={descriptionId} className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
                                        {description}
                                    </p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="mt-8 flex items-center justify-end gap-3">
                                <Button
                                    variant="outline"
                                    onClick={onClose}
                                    disabled={isLoading}
                                    className="px-6 rounded-xl"
                                >
                                    {cancelText}
                                </Button>
                                <Button
                                    variant={style.confirmButtonVariant}
                                    onClick={onConfirm}
                                    isLoading={isLoading}
                                    className="px-6 rounded-xl"
                                >
                                    {confirmText}
                                </Button>
                            </div>
                        </div>

                        {/* Top Close Button */}
                        <div className="absolute top-4 right-4">
                            <IconButton
                                icon="ri-close-line"
                                variant="ghost"
                                onClick={onClose}
                                disabled={isLoading}
                                aria-label="Close dialog"
                                className="text-gray-500 hover:text-gray-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                            />
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

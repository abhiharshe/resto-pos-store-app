import React, { useId, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import IconButton from "./IconButton";
import { useDialogBehavior } from "../../hooks/useDialogBehavior";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
    hideHeader?: boolean;
    className?: string;
}

const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    full: "max-w-full m-4"
};

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    children,
    title,
    size = 'md',
    hideHeader = false,
    className = ""
}) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    useDialogBehavior(isOpen, onClose, dialogRef);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        aria-hidden="true"
                        className="absolute inset-0 bg-slate-400/30 dark:bg-slate-900/40 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={!hideHeader && title ? titleId : undefined}
                        aria-label={hideHeader || !title ? title : undefined}
                        tabIndex={-1}
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={`relative w-full ${sizeClasses[size]} max-h-[calc(100dvh-2rem)] flex flex-col bg-white dark:bg-mauve-900 rounded-3xl shadow-2xl overflow-hidden border border-zinc-100 dark:border-mauve-800 focus:outline-none ${className}`}
                    >
                        {!hideHeader && (
                            <div className="shrink-0 px-6 py-4 border-b border-zinc-100 dark:border-mauve-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-800/50">
                                <h3 id={titleId} className="text-xl font-black text-neutral-900 dark:text-white leading-tight">
                                    {title}
                                </h3>
                                <IconButton
                                    icon="ri-close-line"
                                    variant="ghost"
                                    onClick={onClose}
                                    aria-label="Close dialog"
                                    className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                                />
                            </div>
                        )}
                        {/* Body scrolls when content is taller than the viewport */}
                        <div className="relative flex-1 min-h-0 overflow-y-auto">
                            {children}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default Modal;

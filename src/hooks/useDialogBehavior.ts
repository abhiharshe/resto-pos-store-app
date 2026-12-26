import { RefObject, useEffect, useRef } from 'react';

// Open dialogs, innermost last, so Escape only closes the topmost one.
const openDialogs: symbol[] = [];

/**
 * Shared accessibility behaviour for modal dialogs:
 * - closes on Escape
 * - locks page scroll while open
 * - moves focus into the dialog on open and restores it on close
 */
export const useDialogBehavior = (
    isOpen: boolean,
    onClose: () => void,
    dialogRef: RefObject<HTMLElement | null>,
) => {
    // Keep the latest onClose without re-running the effect on every render.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;

        const dialogToken = Symbol('dialog');
        openDialogs.push(dialogToken);

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        // Focus the dialog itself unless something inside already took focus (e.g. autoFocus input).
        const focusTimer = window.setTimeout(() => {
            const dialog = dialogRef.current;
            if (dialog && !dialog.contains(document.activeElement)) {
                dialog.focus();
            }
        }, 0);

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && openDialogs[openDialogs.length - 1] === dialogToken) {
                event.stopPropagation();
                onCloseRef.current();
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            openDialogs.splice(openDialogs.indexOf(dialogToken), 1);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, [isOpen, dialogRef]);
};

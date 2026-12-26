import { InputHTMLAttributes, forwardRef, ReactNode, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    icon?: string;
    helper?: string;
    rightElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
    label,
    error,
    icon,
    helper,
    rightElement,
    className = '',
    id,
    ...props
}, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = `${inputId}-message`;
    const hasMessage = Boolean(error || helper);

    return (
        <div className="w-full">
            {label && (
                <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
                    {label}
                </label>
            )}
            <div className="relative rounded-md shadow-sm">
                {icon && (
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className={`${icon} text-gray-500 dark:text-zinc-400`} aria-hidden="true" />
                    </div>
                )}
                <input
                    ref={ref}
                    id={inputId}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={hasMessage ? messageId : undefined}
                    className={`block w-full sm:text-sm rounded-md transition-colors py-2 border focus:outline-none focus:ring-2
                        ${icon ? 'pl-10' : 'pl-4'}
                        ${rightElement ? 'pr-24' : 'pr-4'}
                        ${error
                            ? 'border-red-300 text-red-900 placeholder-red-300 focus:ring-red-500/30 focus:border-red-500'
                            : 'border-mauve-200 dark:border-zinc-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-zinc-500 focus:ring-indigo-500/30 focus:border-indigo-500 bg-white dark:bg-neutral-800'
                        }
                        ${className}
                    `}
                    {...props}
                />
                {rightElement && (
                    <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                        {rightElement}
                    </div>
                )}
            </div>
            {error && (
                <p id={messageId} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {error}
                </p>
            )}
            {helper && !error && (
                <p id={messageId} className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                    {helper}
                </p>
            )}
        </div>
    );
});

Input.displayName = 'Input';

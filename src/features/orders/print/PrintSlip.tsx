import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type PaperWidth = '80' | '58';

// The paper is wider than what a thermal head can print on
const PRINTABLE: Record<PaperWidth, { width: string; fontSize: string }> = {
    '80': { width: '72mm', fontSize: '12px' },
    '58': { width: '48mm', fontSize: '10px' },
};

/** Opens the browser's print dialog with only this slip on the page. */
const PrintSlip: React.FC<{ paper: PaperWidth; onDone: () => void; children: React.ReactNode }> = ({ paper, onDone, children }) => {
    const slip = useRef<HTMLDivElement>(null);
    const [finish] = useState(() => onDone);

    useEffect(() => {
        let cancelled = false;
        window.addEventListener('afterprint', finish);
        // Wait a moment (and for the logo) so the slip is not printed half drawn
        const timer = setTimeout(async () => {
            const images = Array.from(slip.current?.querySelectorAll('img') ?? []);
            await Promise.all(images.map(image => image.decode().catch(() => undefined)));
            if (!cancelled) window.print();
        }, 100);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            window.removeEventListener('afterprint', finish);
        };
    }, [finish]);

    return createPortal(
        <div ref={slip} className="print-slip">
            <style>{`
                @media screen { .print-slip { display: none; } }
                @media print {
                    @page { margin: 0; }
                    html, body { margin: 0; background: #fff !important; height: auto !important; overflow: visible !important; }
                    body > *:not(.print-slip) { display: none !important; }
                }
            `}</style>
            <div style={{ ...PRINTABLE[paper], padding: '2mm', color: '#000', fontFamily: 'monospace', lineHeight: 1.35 }}>
                {children}
            </div>
        </div>,
        document.body
    );
};

export default PrintSlip;

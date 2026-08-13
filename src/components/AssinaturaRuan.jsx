import React from 'react';

export default function AssinaturaRuan() {
    return (
        <div
            className="fixed bottom-3 right-4 z-[70] pointer-events-none select-none"
            style={{ opacity: 0.9 }}
        >
            <span
                className="font-bold uppercase tracking-wide text-white"
                style={{
                    fontSize: '1.6rem',
                    fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
                    textShadow: '0 2px 6px rgba(0,0,0,0.5)',
                }}
            >
                Ruan
            </span>
        </div>
    );
}
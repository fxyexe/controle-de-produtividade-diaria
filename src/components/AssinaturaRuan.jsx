import React from 'react';

export default function AssinaturaRuan() {
    return (
        <div
            className="fixed bottom-3 right-4 z-[70] pointer-events-none select-none"
            style={{ opacity: 0.95 }}
        >
            <span
                className="text-white"
                style={{
                    fontSize: '2.4rem',
                    fontFamily: "'Allura', 'Sacramento', 'Parisienne', cursive",
                    fontWeight: 700,
                    textShadow: '0 2px 6px rgba(0,0,0,0.5)',
                    letterSpacing: '0.5px',
                    lineHeight: 1,
                }}
            >
                Ruan
            </span>
        </div>
    );
}
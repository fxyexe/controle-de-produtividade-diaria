import React from 'react';

const SIGN_URL = 'https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/1cb5d4707_generated_image.png';

export default function AssinaturaRuan() {
    return (
        <div
            className="fixed bottom-2 right-2 z-[70] pointer-events-none select-none"
            style={{ opacity: 0.85 }}
        >
            <img
                src={SIGN_URL}
                alt="Ruan"
                className="object-contain"
                style={{ width: 130, height: 'auto', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))' }}
                draggable={false}
            />
        </div>
    );
}
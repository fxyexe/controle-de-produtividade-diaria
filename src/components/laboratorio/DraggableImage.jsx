import React, { useRef, useState, useEffect } from 'react';

export default function DraggableImage({ img, onChange, onDelete, bloqueado }) {
    const [mode, setMode] = useState(null);
    const startRef = useRef({});
    const imgRef = useRef(img);
    const onChangeRef = useRef(onChange);
    imgRef.current = img;
    onChangeRef.current = onChange;

    useEffect(() => {
        if (!mode) return;

        const handleMove = (e) => {
            const s = startRef.current;
            const cur = imgRef.current;
            if (mode === 'drag') {
                onChangeRef.current({
                    ...cur,
                    left: Math.max(0, s.left + (e.clientX - s.mouseX)),
                    top: Math.max(0, s.top + (e.clientY - s.mouseY)),
                });
            } else if (mode === 'resize') {
                onChangeRef.current({
                    ...cur,
                    width: Math.max(50, s.width + (e.clientX - s.mouseX)),
                });
            }
        };

        const handleUp = () => setMode(null);

        document.addEventListener('mousemove', handleMove);
        document.addEventListener('mouseup', handleUp);
        return () => {
            document.removeEventListener('mousemove', handleMove);
            document.removeEventListener('mouseup', handleUp);
        };
    }, [mode]);

    const startDrag = (e) => {
        if (bloqueado) return;
        e.preventDefault();
        e.stopPropagation();
        setMode('drag');
        startRef.current = {
            mouseX: e.clientX,
            mouseY: e.clientY,
            left: img.left,
            top: img.top,
            width: img.width,
        };
    };

    const startResize = (e) => {
        if (bloqueado) return;
        e.preventDefault();
        e.stopPropagation();
        setMode('resize');
        startRef.current = {
            mouseX: e.clientX,
            mouseY: e.clientY,
            left: img.left,
            top: img.top,
            width: img.width,
        };
    };

    return (
        <div
            style={{
                position: 'absolute',
                left: img.left,
                top: img.top,
                width: img.width,
                cursor: bloqueado ? 'default' : (mode === 'drag' ? 'grabbing' : 'move'),
                zIndex: 10,
                userSelect: 'none',
            }}
            onMouseDown={startDrag}
        >
            <img
                src={img.src}
                alt=""
                draggable={false}
                style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    pointerEvents: 'none',
                }}
            />
            {!bloqueado && (
                <>
                    <div className="draggable-handle" style={{
                        position: 'absolute',
                        inset: -2,
                        border: '2px dashed #3b82f6',
                        pointerEvents: 'none',
                        boxSizing: 'border-box',
                    }} />
                    <div
                        className="draggable-handle"
                        style={{
                            position: 'absolute',
                            bottom: -7,
                            right: -7,
                            width: 14,
                            height: 14,
                            background: '#3b82f6',
                            border: '2px solid #fff',
                            borderRadius: '50%',
                            cursor: 'nwse-resize',
                            zIndex: 11,
                        }}
                        onMouseDown={startResize}
                    />
                    <div
                        className="draggable-handle"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onDelete(img.id); }}
                        style={{
                            position: 'absolute',
                            top: -10,
                            right: -10,
                            width: 20,
                            height: 20,
                            background: '#ef4444',
                            border: '2px solid #fff',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            color: '#fff',
                            fontSize: '14px',
                            lineHeight: '16px',
                            zIndex: 11,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                        }}
                    >
                        ×
                    </div>
                </>
            )}
        </div>
    );
}
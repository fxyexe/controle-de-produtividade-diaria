import React, { useState, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

export default function PullToRefresh({ onRefresh, children }) {
    const [isPulling, setIsPulling] = useState(false);
    const [pullDistance, setPullDistance] = useState(0);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const startY = useRef(0);
    const containerRef = useRef(null);

    const PULL_THRESHOLD = 80;

    const handleTouchStart = (e) => {
        if (containerRef.current && containerRef.current.scrollTop === 0) {
            startY.current = e.touches[0].clientY;
        }
    };

    const handleTouchMove = (e) => {
        if (startY.current === 0 || containerRef.current.scrollTop > 0) return;

        const currentY = e.touches[0].clientY;
        const distance = currentY - startY.current;

        if (distance > 0 && distance < PULL_THRESHOLD * 2) {
            setIsPulling(true);
            setPullDistance(distance);
        }
    };

    const handleTouchEnd = async () => {
        if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
            setIsRefreshing(true);
            try {
                await onRefresh();
            } finally {
                setTimeout(() => {
                    setIsRefreshing(false);
                    setIsPulling(false);
                    setPullDistance(0);
                    startY.current = 0;
                }, 500);
            }
        } else {
            setIsPulling(false);
            setPullDistance(0);
            startY.current = 0;
        }
    };

    const pullProgress = Math.min(pullDistance / PULL_THRESHOLD, 1);
    const rotation = pullProgress * 360;

    return (
        <div
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative h-full overflow-y-auto"
        >
            {(isPulling || isRefreshing) && (
                <div
                    className="absolute top-0 left-0 right-0 flex items-center justify-center bg-gradient-to-b from-slate-100 to-transparent transition-all duration-300 z-50"
                    style={{
                        height: `${Math.min(pullDistance, PULL_THRESHOLD)}px`,
                        opacity: pullProgress
                    }}
                >
                    <div className="flex flex-col items-center gap-2">
                        <RefreshCw
                            className={`w-6 h-6 text-slate-600 ${isRefreshing ? 'animate-spin' : ''}`}
                            style={{
                                transform: !isRefreshing ? `rotate(${rotation}deg)` : undefined
                            }}
                        />
                        <span className="text-xs text-slate-600 font-medium">
                            {isRefreshing ? 'Atualizando...' : pullProgress >= 1 ? 'Solte para atualizar' : 'Puxe para atualizar'}
                        </span>
                    </div>
                </div>
            )}
            <div style={{ paddingTop: isPulling || isRefreshing ? `${Math.min(pullDistance, PULL_THRESHOLD)}px` : 0 }}>
                {children}
            </div>
        </div>
    );
}
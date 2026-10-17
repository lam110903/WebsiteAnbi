"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import type { TouchEvent } from "react";

type PdfSlideViewerProps = {
    pages: string;
    pageCount: number;
    title: string;
};

export default function PdfSlideViewer({ pages, pageCount, title }: PdfSlideViewerProps) {
    const [pageNumber, setPageNumber] = useState(1);
    const [imageError, setImageError] = useState(false);
    const touchStart = useRef<{ x: number; y: number } | null>(null);

    const changePage = (direction: -1 | 1) => {
        setImageError(false);
        setPageNumber((current) => Math.min(pageCount, Math.max(1, current + direction)));
    };

    const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
        const touch = event.changedTouches[0];
        if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
        const start = touchStart.current;
        const touch = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !touch) return;

        const deltaX = touch.clientX - start.x;
        const deltaY = touch.clientY - start.y;

        if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
            changePage(deltaX < 0 ? 1 : -1);
        }
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col bg-gray-100">
            <p className="shrink-0 border-b border-gray-200 bg-white px-4 py-2 text-center text-xs text-gray-500 sm:text-sm">
                Vuốt sang trái hoặc phải để chuyển trang
            </p>

            <div
                className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={() => {
                    touchStart.current = null;
                }}
                onContextMenu={(event) => event.preventDefault()}
                style={{ touchAction: "pan-y pinch-zoom" }}
            >
                {imageError ? (
                    <p role="alert" className="max-w-md text-center text-sm text-red-700">
                        Không thể hiển thị trang slide này. Vui lòng thử lại sau.
                    </p>
                ) : (
                    <div className="relative h-full w-full select-none">
                        <Image
                            key={pageNumber}
                            src={`${pages}/${pageNumber}.webp`}
                            alt={`${title}, trang ${pageNumber} / ${pageCount}`}
                            fill
                            sizes="(max-width: 640px) 100vw, 90vw"
                            draggable={false}
                            onError={() => setImageError(true)}
                            className="pointer-events-none object-contain"
                        />
                    </div>
                )}
            </div>

            <div className="flex shrink-0 items-center justify-center gap-4 border-t border-gray-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:py-3">
                <button
                    type="button"
                    onClick={() => changePage(-1)}
                    disabled={pageNumber <= 1 || imageError}
                    aria-label="Xem trang slide trước"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ArrowLeft size={20} aria-hidden="true" />
                </button>
                <p className="min-w-24 text-center text-sm font-semibold tabular-nums text-gray-700" aria-live="polite">
                    Trang {pageNumber} / {pageCount}
                </p>
                <button
                    type="button"
                    onClick={() => changePage(1)}
                    disabled={pageNumber >= pageCount || imageError}
                    aria-label="Xem trang slide tiếp theo"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ArrowRight size={20} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

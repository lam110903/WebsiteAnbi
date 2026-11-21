"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const LuckyWheelButton = ({ bottomOffset = '8rem' }: { bottomOffset?: string }) => {
    const [showText, setShowText] = useState(false);
    const [showWheel, setShowWheel] = useState(true);
    const [showBox, setShowBox] = useState(true);
    const [showTarot, setShowTarot] = useState(true);

    useEffect(() => {
        let hideTimer: ReturnType<typeof setTimeout>;
        const flash = () => {
            setShowText(true);
            hideTimer = setTimeout(() => setShowText(false), 5000);
        };
        const showTimer = setInterval(flash, 15000);
        const initialTimer = setTimeout(flash, 10000);

        return () => {
            clearInterval(showTimer);
            clearTimeout(initialTimer);
            clearTimeout(hideTimer);
        };
    }, []);

    return (
        <>
            {(showWheel || showBox || showTarot) && (
                <div
                    className="fixed z-50 flex items-center flex-row-reverse group"
                    style={{
                        right: '1rem',
                        bottom: bottomOffset,
                        maxWidth: 'calc(100vw - 1rem)',
                    }}
                >
                    {/* 1. Vòng quay */}
                    <div className="relative w-24 h-24 md:w-20 md:h-20">
                        {showWheel && (
                            <>
                                <Link
                                    href="/lucky"
                                    aria-label="Mở vòng quay may mắn"
                                    className="lw-wrap relative z-10 block h-full w-full rounded-full"
                                >
                                    {/* Vòng sáng nhấp nháy phía sau */}
                                    <span className="lw-glow absolute inset-0 rounded-full" aria-hidden="true" />

                                    {/* Phần QUAY: chỉ chứa ảnh, là thẻ div thuần */}
                                    <div className="lw-spin relative h-full w-full rounded-full">
                                        <Image
                                            src="/images/lucky-wheel-icon.png"
                                            alt="Lucky Wheel"
                                            width={96}
                                            height={96}
                                            priority
                                            className="block h-full w-full object-contain select-none pointer-events-none"
                                            draggable={false}
                                        />
                                    </div>

                                    {/* Kim chỉ cố định (không quay) */}
                                    <span className="lw-pointer" aria-hidden="true" />
                                </Link>

                                <button
                                    type="button"
                                    aria-label="Đóng vòng quay may mắn"
                                    title="Đóng vòng quay may mắn"
                                    onClick={() => setShowWheel(false)}
                                    className="absolute -top-1 -right-1 z-30 flex h-6 w-6 items-center justify-center bg-transparent text-2xl font-normal leading-none text-black hover:bg-transparent"
                                >
                                    ×
                                </button>
                            </>
                        )}
                    </div>

                    {/* {showTarot && (
                        <div className="absolute -top-56 right-0 z-20 h-24 w-24 md:-right-2">
                            <Link
                                href="/GiftTarot"
                                aria-label="Mở trò chơi Tarot"
                                className="block h-full w-full transition-transform duration-300 hover:scale-110"
                            >
                                <Image
                                    src="/giftarot.gif"
                                    alt=""
                                    width={96}
                                    height={96}
                                    unoptimized
                                    className="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(168,85,247,0.55)]"
                                />
                            </Link>
                            <button
                                type="button"
                                aria-label="Đóng trò chơi Tarot"
                                title="Đóng trò chơi Tarot"
                                onClick={() => setShowTarot(false)}
                                className="absolute -top-1 -right-1 z-30 flex h-6 w-6 items-center justify-center bg-transparent text-2xl font-normal leading-none text-black hover:bg-transparent"
                            >
                                ×
                            </button>
                        </div>
                    )} */}

                    {showBox && (
                        <div className="absolute -top-[7.5rem] right-0 z-20 h-24 w-24 md:-right-2">
                            <Link href="/box" aria-label="Mở trò chơi hộp quà" className="block h-full w-full">
                                <Image
                                    src="/gift-box-.gif"
                                    alt=""
                                    width={96}
                                    height={96}
                                    unoptimized
                                    className="h-full w-full object-contain"
                                />
                            </Link>
                            <button
                                type="button"
                                aria-label="Đóng trò chơi hộp quà"
                                title="Đóng trò chơi hộp quà"
                                onClick={() => setShowBox(false)}
                                className="absolute -top-1 -right-1 z-30 flex h-6 w-6 items-center justify-center bg-transparent text-2xl font-normal leading-none text-black hover:bg-transparent"
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* 2. Dòng chữ ưu đãi */}
                    {showWheel && (
                        <div
                            className={`
                hidden md:flex mr-[-10px] pr-10 pl-6 py-2 bg-red-600 text-white rounded-l-full font-bold text-sm shadow-lg
                transition-all duration-700 ease-in-out whitespace-nowrap z-0
                ${showText ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'}
                group-hover:translate-x-0 group-hover:opacity-100
            `}
                        >
                            🔥 Vòng Quay Công Nghệ !
                        </div>
                    )}

                    {/* Dùng global vì Link là component, styled-jsx scoped không gắn được class */}
                    <style jsx global>{`
                        @keyframes lw-spin {
                            from { transform: rotate(0deg); }
                            to   { transform: rotate(360deg); }
                        }
                        @keyframes lw-glow {
                            0%, 100% { opacity: .35; transform: scale(.95); }
                            50%      { opacity: .9;  transform: scale(1.18); }
                        }
                        @keyframes lw-tick {
                            0%, 100% { transform: translateX(-50%) rotate(0deg); }
                            50%      { transform: translateX(-50%) rotate(-12deg); }
                        }

                        .lw-wrap {
                            filter: drop-shadow(0 8px 12px rgba(0, 0, 0, .25));
                            transition: transform .35s cubic-bezier(.2, .8, .2, 1);
                        }
                        .lw-wrap:hover { transform: scale(1.1); }

                        .lw-spin {
                            animation: lw-spin 6s linear infinite;
                            will-change: transform;
                            transform-origin: 50% 50%;
                        }
                        .lw-wrap:hover .lw-spin { animation-duration: 1.6s; }

                        .lw-glow {
                            background: radial-gradient(circle, rgba(255, 200, 60, .85) 0%, rgba(255, 90, 60, .45) 55%, transparent 72%);
                            filter: blur(8px);
                            animation: lw-glow 2.4s ease-in-out infinite;
                            z-index: -1;
                        }

                        /* Kim chỉ nhỏ phía trên, đứng yên và rung nhẹ */
                        .lw-pointer {
                            position: absolute;
                            top: -6px;
                            left: 50%;
                            width: 0;
                            height: 0;
                            border-left: 7px solid transparent;
                            border-right: 7px solid transparent;
                            border-top: 14px solid #dc2626;
                            filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .35));
                            transform: translateX(-50%);
                            transform-origin: 50% 0;
                            animation: lw-tick 0.6s ease-in-out infinite;
                            z-index: 5;
                        }

                        @media (prefers-reduced-motion: reduce) {
                            .lw-spin, .lw-glow, .lw-pointer { animation: none; }
                        }
                    `}</style>
                </div>
            )}
        </>
    );
};

export default LuckyWheelButton;
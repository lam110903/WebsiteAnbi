'use client'

import React from 'react'
import { useCallback, useState } from 'react'
import TarotHeader from './TarotHeader'
import Loading from './Loading'
import type { TarotHistoryEntry } from './TarotHistory'
import Link from 'next/link'

export default function GiftCardPage() {
    const [isLoading, setIsLoading] = useState(true)
    const [openedCards, setOpenedCards] = useState<TarotHistoryEntry[]>([])
    const handleRoundReset = useCallback(() => setOpenedCards([]), [])
    const handleLoadingComplete = useCallback(() => setIsLoading(false), [])
    const handleCardOpened = useCallback((cardNumber: number, prize?: { name: string; price?: number } | null, openedAt?: string, hasPrizeResult = true) => {
        setOpenedCards((cards) => [
            ...cards.filter((entry) => entry.cardNumber !== cardNumber),
            {
                cardNumber,
                prizeName: prize?.name,
                prizePrice: prize?.price,
                hasPrizeResult,
                openedAt: openedAt || new Intl.DateTimeFormat('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                }).format(new Date()),
            },
        ])
    }, [])

    if (isLoading) {
        return <Loading onComplete={handleLoadingComplete} />
    }

    return (
        <main className="relative isolate min-h-screen overflow-hidden bg-black text-white">
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
                <div className="absolute inset-0 bg-[url('/tarot5.png')] bg-cover bg-center bg-no-repeat" />
                <div className="absolute inset-0 bg-black/65" />
            </div>
            <div className="relative z-10">
                <TarotHeader
                    openedCards={openedCards}
                    onRoundReset={handleRoundReset}
                    onCardOpened={handleCardOpened}
                />
            </div>
        </main>
    )
}
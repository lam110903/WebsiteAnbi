'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'

export type BoxGift = {
    id: string
    code: string
    title: string
    description: string
    image: string
    accent: string
    openRate: 0 | 5 | 10
}

type GiftPickerProps = {
    onGiftSelected?: (gift: BoxGift) => void
}

export default function GiftPicker({ onGiftSelected }: GiftPickerProps) {
    const [gifts, setGifts] = useState<BoxGift[]>([])
    const [selectedGift, setSelectedGift] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadGifts = async () => {
            try {
                const response = await fetch('/api/admin/box-awards', { cache: 'no-store' })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || 'Không thể tải giải thưởng')

                const accents = ['from-amber-300 to-orange-500', 'from-cyan-300 to-blue-500', 'from-fuchsia-300 to-pink-500']
                const configuredAwards = (data.data || [])
                    .sort((first: { createdAt?: string }, second: { createdAt?: string }) => {
                        const firstCreatedAt = first.createdAt ? Date.parse(first.createdAt) : 0
                        const secondCreatedAt = second.createdAt ? Date.parse(second.createdAt) : 0
                        return firstCreatedAt - secondCreatedAt
                    })
                    .map((award: { _id?: string; code?: string; name: string; description: string; imageUrl?: string; openRate?: number }, index: number): BoxGift => {
                        return {
                            id: String(award._id),
                            code: award.code || 'Chưa có mã',
                            title: award.name,
                            description: award.description,
                            image: award.imageUrl || '/box.png',
                            accent: accents[index % accents.length],
                            openRate: award.openRate === 0 || award.openRate === 10 ? award.openRate : 5,
                        }
                    })
                setGifts(configuredAwards.slice(0, 3))
            } catch {
                setGifts([])
            } finally {
                setLoading(false)
            }
        }

        loadGifts()
    }, [])

    return (
        <form
            className="mx-auto w-full max-w-4xl"
            onSubmit={(event) => {
                event.preventDefault()
                const selectedGiftItem = gifts.find((gift) => gift.id === selectedGift)
                if (selectedGiftItem) onGiftSelected?.(selectedGiftItem)
            }}
        >
            <div className="mb-8 text-center">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#687260]">Lựa chọn của bạn</p>
                <h2 className="text-3xl font-semibold tracking-tight text-[#20251f] sm:text-4xl">Chọn 1 trong 3 phần quà</h2>
            </div>

            {loading && <p className="py-12 text-center text-sm text-[#687260]">Đang tải giải thưởng...</p>}

            {!loading && gifts.length === 0 && (
                <p className="rounded-2xl border border-dashed border-[#d5d9ce] px-5 py-12 text-center text-sm text-[#687260]">Chưa có giải thưởng để lựa chọn.</p>
            )}

            {!loading && gifts.length > 0 && <div className="grid max-h-[55vh] content-start gap-4 overflow-y-auto pr-2 sm:grid-cols-3">
                {gifts.map((gift, index) => {
                    const isSelected = selectedGift === gift.id

                    return (
                        <button
                            key={gift.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedGift(gift.id)}
                            className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-300 ${isSelected
                                ? 'border-[#53634d] bg-white shadow-[0_14px_32px_rgba(59,66,46,0.16)] -translate-y-1'
                                : 'border-white/70 bg-white/50 hover:-translate-y-1 hover:bg-white/80'
                                }`}
                            style={{ animationDelay: `${index * 140}ms` }}
                        >
                            <div className={`relative aspect-square overflow-hidden rounded-xl bg-linear-to-br ${gift.accent}`}>
                                <div className="absolute inset-0 bg-white/15" />
                                <span className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-xs font-bold text-[#53634d] shadow-sm">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <Image
                                    src={gift.image}
                                    alt={gift.title}
                                    fill
                                    sizes="(min-width: 640px) 33vw, 100vw"
                                    unoptimized
                                    className="object-contain p-8 transition-transform duration-500 group-hover:scale-105"
                                />
                            </div>
                            <div className="px-1 pb-1 pt-4">
                                <div className="mb-1 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold text-[#20251f]">{gift.title}</h3>
                                    </div>
                                    <span
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${isSelected
                                            ? 'border-[#53634d] bg-[#53634d] text-white'
                                            : 'border-[#b8c0b1] text-transparent'
                                            }`}
                                    >
                                        ✓
                                    </span>
                                </div>
                                <p className="text-sm leading-5 text-[#687260]">{gift.description}</p>
                            </div>
                        </button>
                    )
                })}
            </div>}

            <button
                type="submit"
                disabled={!selectedGift}
                className="mx-auto mt-8 block rounded-full bg-[#53634d] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#3f4e3a] disabled:cursor-not-allowed disabled:opacity-40"
            >
                Xác nhận lựa chọn
            </button>
        </form>
    )
}

'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ImagePlus, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'

type TarotCardType = 'special' | 'secondary' | 'default'
type TarotOpenRate = 0 | 10 | 50 | 100

interface TarotCard {
    id: string
    code: string
    name: string
    price: number
    openRate: TarotOpenRate
    type: TarotCardType
    position: number
    imageUrl: string
}

interface TarotCardsResponse {
    success: boolean
    data?: TarotCard[]
    error?: string
}

interface TarotCardResponse {
    success: boolean
    data?: TarotCard
    error?: string
}

interface TarotPlayerRound {
    uid: string
    name: string
    email: string
    openedCount: number
    openedCardNumbers: number[]
    shuffledAt: string
}

interface TarotPlayerRoundsResponse {
    success: boolean
    data?: TarotPlayerRound[]
    error?: string
}

const EMPTY_FORM = {
    name: '',
    price: '0',
    openRate: '10' as `${TarotOpenRate}`,
    type: 'default' as TarotCardType,
}

const TYPE_LABELS: Record<TarotCardType, string> = {
    special: 'Sản phẩm đặc biệt',
    secondary: 'Sản phẩm phụ',
    default: 'Sản phẩm mặc định',
}

export default function AdminTarotPage() {
    const [cards, setCards] = useState<TarotCard[]>([])
    const [editingCard, setEditingCard] = useState<TarotCard | null>(null)
    const [form, setForm] = useState(EMPTY_FORM)
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [notice, setNotice] = useState<string | null>(null)
    const [playerRounds, setPlayerRounds] = useState<TarotPlayerRound[]>([])
    const [roundsLoading, setRoundsLoading] = useState(true)
    const [resettingUid, setResettingUid] = useState<string | null>(null)
    const imageInputRef = useRef<HTMLInputElement>(null)

    const specialCount = useMemo(() => cards.filter((card) => card.type === 'special').length, [cards])
    const secondaryCount = useMemo(() => cards.filter((card) => card.type === 'secondary').length, [cards])

    useEffect(() => {
        if (!imageFile) {
            setImagePreview(null)
            return
        }

        const previewUrl = URL.createObjectURL(imageFile)
        setImagePreview(previewUrl)
        return () => URL.revokeObjectURL(previewUrl)
    }, [imageFile])

    useEffect(() => {
        let cancelled = false

        const loadCards = async () => {
            setLoading(true)
            setError(null)
            try {
                const response = await fetch('/api/admin/tarot-cards', { cache: 'no-store' })
                const result: TarotCardsResponse = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.error || 'Không thể tải danh sách Tarot')
                }
                if (!cancelled) setCards(result.data || [])
            } catch (loadError) {
                if (!cancelled) {
                    setError(loadError instanceof Error ? loadError.message : 'Không thể tải danh sách Tarot')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        void loadCards()
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        let cancelled = false

        const loadPlayerRounds = async () => {
            setRoundsLoading(true)
            try {
                const response = await fetch('/api/admin/tarot-rounds', { cache: 'no-store' })
                const result: TarotPlayerRoundsResponse = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.error || 'Không thể tải tiến trình người chơi')
                }
                if (!cancelled) setPlayerRounds(result.data || [])
            } catch (loadError) {
                if (!cancelled) {
                    setError(loadError instanceof Error ? loadError.message : 'Không thể tải tiến trình người chơi')
                }
            } finally {
                if (!cancelled) setRoundsLoading(false)
            }
        }

        void loadPlayerRounds()
        return () => {
            cancelled = true
        }
    }, [])

    const resetForm = () => {
        setEditingCard(null)
        setForm(EMPTY_FORM)
        setImageFile(null)
        setImagePreview(null)
        setError(null)
        setNotice(null)
        if (imageInputRef.current) imageInputRef.current.value = ''
    }

    const startEditing = (card: TarotCard) => {
        setEditingCard(card)
        setForm({
            name: card.name,
            price: String(card.price),
            openRate: String(card.openRate) as `${TarotOpenRate}`,
            type: card.type,
        })
        setImageFile(null)
        setImagePreview(null)
        setError(null)
        setNotice(null)
        if (imageInputRef.current) imageInputRef.current.value = ''
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] || null
        setImageFile(file)
        setError(null)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setSaving(true)
        setError(null)
        setNotice(null)

        try {
            const body = new FormData()
            if (editingCard) body.set('id', editingCard.id)
            body.set('name', form.name.trim())
            body.set('price', form.price)
            body.set('openRate', form.openRate)
            body.set('type', form.type)
            if (imageFile) body.set('image', imageFile)

            const response = await fetch('/api/admin/tarot-cards', {
                method: editingCard ? 'PUT' : 'POST',
                body,
            })
            const result: TarotCardResponse = await response.json()
            if (!response.ok || !result.success || !result.data) {
                throw new Error(result.error || 'Không thể lưu sản phẩm Tarot')
            }

            const savedCard = result.data
            if (editingCard) {
                setCards((current) => current.map((card) => card.id === savedCard.id ? savedCard : card))
                setNotice('Đã cập nhật sản phẩm Tarot.')
            } else {
                setCards((current) => [...current, savedCard].sort((a, b) => a.position - b.position))
                setNotice('Đã thêm sản phẩm Tarot.')
            }

            setEditingCard(null)
            setForm(EMPTY_FORM)
            setImageFile(null)
            setImagePreview(null)
            if (imageInputRef.current) imageInputRef.current.value = ''
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'Không thể lưu sản phẩm Tarot')
        } finally {
            setSaving(false)
        }
    }

    const deleteCard = async (card: TarotCard) => {
        if (!window.confirm(`Bạn có chắc muốn xóa "${card.name}"?`)) return

        setDeletingId(card.id)
        setError(null)
        setNotice(null)
        try {
            const response = await fetch(`/api/admin/tarot-cards?id=${encodeURIComponent(card.id)}`, {
                method: 'DELETE',
            })
            const result: { success: boolean; error?: string } = await response.json()
            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Không thể xóa sản phẩm Tarot')
            }

            setCards((current) => current.filter((item) => item.id !== card.id))
            if (editingCard?.id === card.id) resetForm()
            setNotice('Đã xóa sản phẩm Tarot.')
        } catch (deleteError) {
            setError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa sản phẩm Tarot')
        } finally {
            setDeletingId(null)
        }
    }

    const resetPlayerRound = async (player: TarotPlayerRound) => {
        const confirmed = window.confirm(
            `Làm lại lượt Tarot của ${player.name}? Tiến trình tuần này sẽ bị xóa và tài khoản có thể chơi lại từ đầu.`
        )
        if (!confirmed) return

        setResettingUid(player.uid)
        setError(null)
        setNotice(null)
        try {
            const response = await fetch('/api/admin/tarot-rounds', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid: player.uid }),
            })
            const result: { success: boolean; error?: string } = await response.json()
            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Không thể làm lại lượt Tarot')
            }

            setPlayerRounds((current) => current.filter((round) => round.uid !== player.uid))
            setNotice(`Đã làm lại tiến trình Tarot cho ${player.name}.`)
        } catch (resetError) {
            setError(resetError instanceof Error ? resetError.message : 'Không thể làm lại lượt Tarot')
        } finally {
            setResettingUid(null)
        }
    }

    const canChooseType = (type: TarotCardType) => {
        if (editingCard?.type === type) return true
        if (type === 'special') return specialCount < 1
        if (type === 'secondary') return secondaryCount < 4
        return true
    }

    const selectedImage = imagePreview || editingCard?.imageUrl

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Quản trị hệ thống</p>
                        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Quản lý bộ bài Tarot</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                            Quản lý tối đa 20 sản phẩm, hình ảnh, giá tiền, tỷ lệ mở và loại giải thưởng.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm">
                        <span className="text-slate-400">Đã cấu hình </span>
                        <strong className="text-orange-200">{cards.length} / 20</strong>
                        <span className="text-slate-400"> sản phẩm</span>
                    </div>
                </header>

                {error && (
                    <div role="alert" className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                        {error}
                    </div>
                )}
                {notice && (
                    <div role="status" className="mb-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
                        {notice}
                    </div>
                )}

                <section className="mb-10 rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-black/20 sm:p-7">
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-bold">{editingCard ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                            <p className="mt-1 text-sm text-slate-400">
                                Đặc biệt: {specialCount}/1 · Giải phụ: {secondaryCount}/4 · Mặc định: không giới hạn trong 20 sản phẩm
                            </p>
                        </div>
                        {editingCard && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10"
                            >
                                <X size={16} aria-hidden="true" />
                                Hủy sửa
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
                        <div className="grid content-start gap-5 sm:grid-cols-2">
                            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
                                Tên sản phẩm
                                <input
                                    value={form.name}
                                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                                    maxLength={120}
                                    required
                                    placeholder="Ví dụ: Voucher mua sắm"
                                    className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-orange-300/60 focus:ring-2 focus:ring-orange-300/10"
                                />
                            </label>

                            <label className="grid gap-2 text-sm font-medium">
                                Giá tiền (₫)
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={form.price}
                                    onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
                                    required
                                    className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-orange-300/60 focus:ring-2 focus:ring-orange-300/10"
                                />
                            </label>

                            <label className="grid gap-2 text-sm font-medium">
                                Tỷ lệ mở
                                <select
                                    value={form.openRate}
                                    onChange={(event) => setForm((current) => ({ ...current, openRate: event.target.value as `${TarotOpenRate}` }))}
                                    className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-orange-300/60"
                                >
                                    <option value="100">100% — chắc chắn mở</option>
                                    <option value="50">50% — tỷ lệ thấp</option>
                                    <option value="10">10% — phần thưởng gần cuối ván</option>
                                    <option value="0">0% — phần thưởng ở lượt cuối</option>
                                </select>
                            </label>

                            <fieldset className="grid gap-2 sm:col-span-2">
                                <legend className="mb-2 text-sm font-medium">Phân loại sản phẩm</legend>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {(['special', 'secondary', 'default'] as const).map((type) => (
                                        <label
                                            key={type}
                                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                                                form.type === type
                                                    ? 'border-orange-300/50 bg-orange-300/[0.08]'
                                                    : 'border-white/10 bg-slate-900/60 hover:border-white/20'
                                            } ${!canChooseType(type) ? 'cursor-not-allowed opacity-50' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="type"
                                                value={type}
                                                checked={form.type === type}
                                                disabled={!canChooseType(type)}
                                                onChange={() => setForm((current) => ({ ...current, type }))}
                                                className="mt-1 accent-orange-400"
                                            />
                                            <span>
                                                <span className="block text-sm font-semibold">{TYPE_LABELS[type]}</span>
                                                <span className="mt-1 block text-xs text-slate-400">
                                                    {type === 'special' ? 'Chỉ chọn được 1 sản phẩm' : type === 'secondary' ? 'Tối đa 4 sản phẩm' : 'Các sản phẩm còn lại'}
                                                </span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        </div>

                        <div className="grid content-start gap-3">
                            <span className="text-sm font-medium">Ảnh sản phẩm</span>
                            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-slate-900/70 text-center transition hover:border-orange-300/50">
                                {selectedImage ? (
                                    <Image
                                        src={selectedImage}
                                        alt="Xem trước ảnh sản phẩm"
                                        width={320}
                                        height={320}
                                        unoptimized
                                        className="h-full w-full object-contain p-4"
                                    />
                                ) : (
                                    <span className="px-5 text-slate-400">
                                        <ImagePlus size={32} className="mx-auto mb-3 text-orange-200" aria-hidden="true" />
                                        <span className="block text-sm font-semibold text-slate-200">Tải ảnh từ thiết bị</span>
                                        <span className="mt-1 block text-xs">PNG, JPG hoặc WEBP · tối đa 8 MB</span>
                                    </span>
                                )}
                                <input
                                    ref={imageInputRef}
                                    key={editingCard?.id || 'new-card'}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    required={!editingCard}
                                    className="sr-only"
                                />
                            </label>
                            {imageFile && <p className="truncate text-xs text-slate-400">{imageFile.name}</p>}
                            <p className="text-xs leading-5 text-slate-500">
                                {editingCard ? 'Để trống nếu muốn giữ ảnh hiện tại.' : 'Chọn ảnh để tạo sản phẩm.'}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3 sm:col-span-2">
                            <button
                                type="submit"
                                disabled={saving || (!editingCard && cards.length >= 20)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-300 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {editingCard ? <Save size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
                                {saving ? 'Đang lưu...' : editingCard ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
                            </button>
                            {!editingCard && cards.length >= 20 && (
                                <p className="self-center text-sm text-amber-200">Đã đủ 20 sản phẩm. Xóa sản phẩm để tạo mục mới.</p>
                            )}
                        </div>
                    </form>
                </section>

                <section aria-labelledby="tarot-products-title">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 id="tarot-products-title" className="text-xl font-bold">Danh sách sản phẩm Tarot</h2>
                        <span className="text-sm text-slate-400">{cards.length} / 20</span>
                    </div>

                    {loading ? (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center text-slate-400">
                            Đang tải danh sách sản phẩm...
                        </div>
                    ) : cards.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">
                            Chưa có sản phẩm Tarot. Hãy thêm sản phẩm đầu tiên ở biểu mẫu phía trên.
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {cards.map((card) => (
                                <article key={card.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
                                    <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-900/80 p-4">
                                        <Image
                                            src={card.imageUrl}
                                            alt={card.name}
                                            width={480}
                                            height={360}
                                            unoptimized
                                            className="h-full w-full object-contain"
                                        />
                                        <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-slate-200">
                                            Lá {card.position}
                                        </span>
                                        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                            card.type === 'special'
                                                ? 'bg-amber-300/15 text-amber-200'
                                                : card.type === 'secondary'
                                                    ? 'bg-fuchsia-300/15 text-fuchsia-200'
                                                    : 'bg-white/10 text-slate-300'
                                        }`}>
                                            {TYPE_LABELS[card.type]}
                                        </span>
                                    </div>
                                    <div className="p-4">
                                        <h3 className="truncate font-bold text-white" title={card.name}>{card.name}</h3>
                                        <p className="mt-1 text-xs font-medium tracking-wider text-slate-400">
                                            Mã sản phẩm: <span className="font-mono text-amber-200">{card.code}</span>
                                        </p>
                                        <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                                            <span className="font-semibold text-orange-200">{card.price.toLocaleString('vi-VN')} ₫</span>
                                            <span className="text-slate-400">Tỷ lệ {card.openRate}%</span>
                                        </div>
                                        {card.openRate === 0 && (
                                            <p className="mt-2 text-xs leading-5 text-slate-500">Chỉ mở khi đây là lá cuối cùng.</p>
                                        )}
                                        <div className="mt-4 flex gap-2 border-t border-white/[0.07] pt-3">
                                            <button
                                                type="button"
                                                onClick={() => startEditing(card)}
                                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                                            >
                                                <Pencil size={15} aria-hidden="true" />
                                                Sửa
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => deleteCard(card)}
                                                disabled={deletingId === card.id}
                                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-400/20 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-400/10 disabled:opacity-50"
                                            >
                                                <Trash2 size={15} aria-hidden="true" />
                                                {deletingId === card.id ? 'Đang xóa...' : 'Xóa'}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <section aria-labelledby="tarot-players-title" className="mt-10">
                    <div className="mb-4">
                        <h2 id="tarot-players-title" className="text-xl font-bold">Tiến trình người chơi tuần này</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Xem tài khoản đã xào bài, số lá đã mở và đặt lại lượt chơi riêng cho từng tài khoản.
                        </p>
                    </div>

                    {roundsLoading ? (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-slate-400">
                            Đang tải tiến trình người chơi...
                        </div>
                    ) : playerRounds.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-slate-400">
                            Chưa có tài khoản nào xào bài trong tuần này.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {playerRounds.map((player) => (
                                <article
                                    key={player.uid}
                                    className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                                >
                                    <div className="min-w-0">
                                        <h3 className="truncate font-bold text-white">{player.name}</h3>
                                        <p className="mt-1 truncate text-xs text-slate-400">
                                            {player.email || `UID: ${player.uid}`}
                                        </p>
                                        <p className="mt-2 text-sm text-orange-200">
                                            Đã mở {player.openedCount} / 20 lá
                                            {player.openedCardNumbers.length > 0
                                                ? ` · Lá số ${player.openedCardNumbers.join(', ')}`
                                                : ' · Chưa mở lá nào'}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Bắt đầu lượt: {new Intl.DateTimeFormat('vi-VN', {
                                                dateStyle: 'short',
                                                timeStyle: 'short',
                                            }).format(new Date(player.shuffledAt))}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => resetPlayerRound(player)}
                                        disabled={resettingUid === player.uid}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2.5 text-sm font-bold text-amber-100 transition hover:bg-amber-300/20 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <RotateCcw size={16} aria-hidden="true" />
                                        {resettingUid === player.uid ? 'Đang làm lại...' : 'Làm lại lượt'}
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    )
}

'use client';
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Minus, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'

type Award = {
    id: string
    code: string
    name: string
    description: string
    bonusBalance: number
    openRate: 0 | 5 | 10
    winCountAdjustment: number
    image: string
    createdAt?: string
}

type BoxSpinRecord = {
    id: string
    result: 'win' | 'miss'
    bonusCredited?: number
    selectedAward: { code: string; name: string; description: string; imageUrl: string; bonusBalance?: number; openRate?: number }
    displayedAward: { code: string; name: string; description: string; imageUrl: string; bonusBalance?: number; openRate?: number }
    user: { uid: string; name: string; email: string }
    createdAt?: string
}

const AdminBoxPage = () => {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [bonusBalance, setBonusBalance] = useState('0')
    const [openRate, setOpenRate] = useState<'0' | '5' | '10'>('5')
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [awards, setAwards] = useState<Award[]>([])
    const [editingId, setEditingId] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [spinHistory, setSpinHistory] = useState<BoxSpinRecord[]>([])
    const [historyLoading, setHistoryLoading] = useState(true)
    const [historyError, setHistoryError] = useState<string | null>(null)
    const [historyPage, setHistoryPage] = useState(1)
    const [historyTotal, setHistoryTotal] = useState(0)
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0)
    const [actualDisplayCounts, setActualDisplayCounts] = useState<Record<string, number>>({})
    const [winCountAdjustments, setWinCountAdjustments] = useState<Record<string, number>>({})
    const [adjustingCode, setAdjustingCode] = useState<string | null>(null)
    const [deletingSpinId, setDeletingSpinId] = useState<string | null>(null)
    const hasLoadedSpinHistory = useRef(false)

    const mapAward = (item: { _id?: string; id?: string; code?: string; name: string; description: string; bonusBalance?: number; openRate?: number; winCountAdjustment?: number; imageUrl?: string; image?: string; createdAt?: string }): Award => ({
        id: String(item._id || item.id),
        code: item.code || 'Chưa có mã',
        name: item.name,
        description: item.description,
        bonusBalance: item.bonusBalance || 0,
        openRate: item.openRate === 0 || item.openRate === 10 ? item.openRate : 5,
        winCountAdjustment: item.winCountAdjustment || 0,
        image: item.imageUrl || item.image || '',
        createdAt: item.createdAt,
    })

    const sortAwardsByCreation = (items: Award[]) => [...items].sort((first, second) => {
        const firstCreatedAt = first.createdAt ? Date.parse(first.createdAt) : 0
        const secondCreatedAt = second.createdAt ? Date.parse(second.createdAt) : 0
        return firstCreatedAt - secondCreatedAt
    })

    const adjustWinCount = async (code: string, delta: 1 | -1) => {
        setAdjustingCode(code)
        setError(null)
        try {
            const response = await fetch('/api/admin/box-spins', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, delta }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || 'Không thể điều chỉnh số lượt hiển thị')
            setWinCountAdjustments((current) => ({ ...current, [code]: (current[code] ?? 0) + delta }))
        } catch (adjustError) {
            setError(adjustError instanceof Error ? adjustError.message : 'Không thể điều chỉnh số lượt hiển thị')
        } finally {
            setAdjustingCode(null)
        }
    }

    const deleteSpin = async (spin: BoxSpinRecord) => {
        if (!window.confirm(`Xóa lượt mở hộp của ${spin.user.email || spin.user.uid}?`)) return

        setDeletingSpinId(spin.id)
        setHistoryError(null)
        try {
            const response = await fetch(`/api/admin/box-spins?id=${encodeURIComponent(spin.id)}`, { method: 'DELETE' })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || 'Không thể xóa lịch sử mở hộp')
            setHistoryRefreshKey((current) => current + 1)
        } catch (deleteError) {
            setHistoryError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa lịch sử mở hộp')
        } finally {
            setDeletingSpinId(null)
        }
    }

    useEffect(() => {
        const loadAwards = async () => {
            try {
                const response = await fetch('/api/admin/box-awards', { cache: 'no-store' })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || 'Không thể tải giải thưởng')
                setAwards(sortAwardsByCreation((data.data || []).map(mapAward)))
            } catch (loadError) {
                setError(loadError instanceof Error ? loadError.message : 'Không thể tải giải thưởng')
            } finally {
                setLoading(false)
            }
        }

        loadAwards()
    }, [])

    useEffect(() => {
        let cancelled = false

        const loadSpinHistory = async () => {
            setHistoryLoading(!hasLoadedSpinHistory.current)
            setHistoryError(null)
            try {
                const response = await fetch(`/api/admin/box-spins?page=${historyPage}`, { cache: 'no-store' })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || 'Không thể tải lịch sử mở hộp')
                if (cancelled) return

                setSpinHistory(data.history || [])
                setHistoryTotal(data.totalRecords || 0)
                setActualDisplayCounts(data.actualDisplayCounts || {})
                setWinCountAdjustments(data.winCountAdjustments || {})
                hasLoadedSpinHistory.current = true
            } catch (historyLoadError) {
                if (!cancelled) {
                    setHistoryError(historyLoadError instanceof Error ? historyLoadError.message : 'Không thể tải lịch sử mở hộp')
                }
            } finally {
                if (!cancelled) setHistoryLoading(false)
            }
        }

        loadSpinHistory()
        return () => {
            cancelled = true
        }
    }, [historyPage, historyRefreshKey])

    useEffect(() => {
        const refreshHistory = () => setHistoryRefreshKey((current) => current + 1)
        const intervalId = window.setInterval(refreshHistory, 10_000)
        window.addEventListener('focus', refreshHistory)

        return () => {
            window.clearInterval(intervalId)
            window.removeEventListener('focus', refreshHistory)
        }
    }, [])

    const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        setImageFile(file)
        setImagePreview(URL.createObjectURL(file))
    }

    const resetForm = () => {
        setName('')
        setDescription('')
        setBonusBalance('0')
        setOpenRate('5')
        setImageFile(null)
        setImagePreview(null)
        setEditingId(null)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!name.trim() || !description.trim() || (!imagePreview && !editingId)) return

        setSaving(true)
        setError(null)
        try {
            const formData = new FormData()
            formData.append('name', name.trim())
            formData.append('description', description.trim())
            formData.append('bonusBalance', bonusBalance || '0')
            formData.append('openRate', openRate)
            if (editingId) formData.append('id', editingId)
            if (imageFile) formData.append('file', imageFile)

            const response = await fetch('/api/admin/box-awards', {
                method: editingId ? 'PUT' : 'POST',
                body: formData,
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || 'Không thể lưu giải thưởng')

            const savedAward = mapAward(data.data)
            setAwards((currentAwards) => editingId
                ? sortAwardsByCreation(currentAwards.map((award) => award.id === editingId ? savedAward : award))
                : sortAwardsByCreation([...currentAwards, savedAward]))
            resetForm()
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'Không thể lưu giải thưởng')
        } finally {
            setSaving(false)
        }
    }

    const handleEdit = (award: Award) => {
        setEditingId(award.id)
        setName(award.name)
        setDescription(award.description)
        setBonusBalance(String(award.bonusBalance))
        setOpenRate(String(award.openRate) as '0' | '5' | '10')
        setImageFile(null)
        setImagePreview(award.image)
        setError(null)
    }

    const handleDelete = async (id: string) => {
        if (!window.confirm('Bạn có chắc muốn xóa giải thưởng này?')) return

        try {
            const response = await fetch(`/api/admin/box-awards?id=${id}`, { method: 'DELETE' })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || 'Không thể xóa giải thưởng')
            setAwards((currentAwards) => currentAwards.filter((award) => award.id !== id))
            if (editingId === id) resetForm()
        } catch (deleteError) {
            setError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa giải thưởng')
        }
    }

    return (
        <main className="min-h-screen bg-[#f6f7f2] p-5 text-[#20251f] sm:p-8">
            <div className="mx-auto max-w-6xl">
                <header className="mb-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#687260]">Khu vực quản trị</p>
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Quản lý giải thưởng</h1>
                    <p className="mt-2 text-[#687260]">Tạo phần quà với tên, mô tả và hình ảnh hiển thị.</p>
                </header>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                    <form onSubmit={handleSubmit} className="rounded-3xl border border-[#d9ded3] bg-white p-5 shadow-[0_18px_45px_rgba(59,66,46,0.08)] sm:p-7">
                        <div className="mb-6">
                            <h2 className="text-xl font-semibold">{editingId ? 'Sửa giải thưởng' : 'Thêm giải thưởng'}</h2>
                            <p className="mt-1 text-sm text-[#687260]">Các trường đều cần được hoàn tất.</p>
                        </div>

                        {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</p>}

                        <label className="mb-5 block">
                            <span className="mb-2 block text-sm font-semibold">Tên giải thưởng</span>
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Ví dụ: Hộp may mắn"
                                className="w-full rounded-xl border border-[#d9ded3] px-4 py-3 outline-none transition focus:border-[#53634d] focus:ring-2 focus:ring-[#53634d]/15"
                            />
                        </label>

                        <fieldset className="mb-5">
                            <legend className="mb-2 block text-sm font-semibold">Tỷ lệ mở thưởng</legend>
                            <div className="grid grid-cols-3 gap-2">
                                {([
                                    ['0', '0%', 'Không thể trúng'],
                                    ['5', '50%', 'Cơ hội 1/2'],
                                    ['10', '100%', 'Chắc chắn trúng'],
                                ] as const).map(([value, label, detail]) => (
                                    <label key={value} className={`cursor-pointer rounded-xl border p-3 transition-colors ${openRate === value ? 'border-[#53634d] bg-[#edf2e9]' : 'border-[#d9ded3] hover:bg-[#f7f8f4]'}`}>
                                        <input
                                            type="radio"
                                            name="openRate"
                                            value={value}
                                            checked={openRate === value}
                                            onChange={() => setOpenRate(value)}
                                            className="sr-only"
                                        />
                                        <span className="block text-center text-lg font-bold text-[#53634d]">{label}</span>
                                        <span className="mt-1 block text-center text-[11px] leading-4 text-[#687260]">{detail}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <label className="mb-5 block">
                            <span className="mb-2 block text-sm font-semibold">Tiền thưởng thêm (cộng vào số dư)</span>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    value={bonusBalance}
                                    onChange={(event) => setBonusBalance(event.target.value)}
                                    placeholder="0"
                                    className="w-full rounded-xl border border-[#d9ded3] px-4 py-3 pr-14 outline-none transition focus:border-[#53634d] focus:ring-2 focus:ring-[#53634d]/15"
                                />
                                <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-[#899281]">VNĐ</span>
                            </div>
                        </label>

                        <label className="mb-5 block">
                            <span className="mb-2 block text-sm font-semibold">Mô tả</span>
                            <textarea
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="Mô tả ngắn về phần quà"
                                rows={4}
                                className="w-full resize-none rounded-xl border border-[#d9ded3] px-4 py-3 outline-none transition focus:border-[#53634d] focus:ring-2 focus:ring-[#53634d]/15"
                            />
                        </label>

                        <div className="mb-6">
                            <span className="mb-2 block text-sm font-semibold">Ảnh giải thưởng</span>
                            <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#cbd3c3] bg-[#f7f8f4] px-4 text-center transition hover:border-[#53634d] hover:bg-[#f0f3ec]">
                                {imagePreview ? (
                                    <Image src={imagePreview} alt="Ảnh xem trước giải thưởng" width={120} height={120} unoptimized className="h-28 w-28 rounded-xl object-contain" />
                                ) : (
                                    <>
                                        <span className="mb-2 text-3xl text-[#899281]">＋</span>
                                        <span className="text-sm font-semibold text-[#53634d]">Chọn ảnh từ thiết bị</span>
                                        <span className="mt-1 text-xs text-[#899281]">PNG, JPG hoặc WEBP</span>
                                    </>
                                )}
                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} className="sr-only" />
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={saving || !name.trim() || !description.trim() || (!imagePreview && !editingId)}
                            className="w-full rounded-xl bg-[#53634d] px-5 py-3 font-semibold text-white transition hover:bg-[#3f4e3a] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Thêm giải thưởng'}
                        </button>
                        {editingId && (
                            <button type="button" onClick={resetForm} className="mt-3 w-full rounded-xl border border-[#d9ded3] px-5 py-3 font-semibold text-[#53634d] transition hover:bg-[#f7f8f4]">
                                Hủy chỉnh sửa
                            </button>
                        )}
                    </form>

                    <section className="rounded-3xl border border-[#d9ded3] bg-white p-5 shadow-[0_18px_45px_rgba(59,66,46,0.08)] sm:p-7">
                        <div className="mb-6 flex items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-semibold">Danh sách giải thưởng</h2>
                                <p className="mt-1 text-sm text-[#687260]">{awards.length} phần quà đã thêm</p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex min-h-56 items-center justify-center text-sm text-[#899281]">Đang tải giải thưởng...</div>
                        ) : awards.length === 0 ? (
                            <div className="flex min-h-56 items-center justify-center rounded-2xl border border-dashed border-[#d9ded3] bg-[#f7f8f4] p-6 text-center text-sm text-[#899281]">
                                Chưa có giải thưởng. Hãy thêm phần quà đầu tiên.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {awards.map((award, index) => (
                                    <article key={award.id} className="flex items-center gap-4 rounded-2xl border border-[#e5e9e0] p-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#53634d] text-xs font-bold text-white">
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <Image src={award.image} alt={award.name} width={72} height={72} unoptimized className="h-18 w-18 rounded-xl bg-[#f7f8f4] object-contain" />
                                        <div className="min-w-0">
                                            <h3 className="truncate font-semibold">{award.name}</h3>
                                            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#c48a3a]">Mã: {award.code}</p>
                                            <p className="mt-1 text-xs font-semibold text-[#53634d]">Tỷ lệ trúng: {award.openRate === 0 ? '0% (không trúng)' : award.openRate === 5 ? '50%' : '100% (chắc chắn)'}</p>
                                            <p className="mt-1 text-xs font-semibold text-emerald-700">Thưởng thêm: +{award.bonusBalance.toLocaleString('vi-VN')}đ</p>
                                            <p className="mt-1 line-clamp-2 text-sm text-[#687260]">{award.description}</p>
                                            <div className="mt-3 flex items-center gap-2">
                                                <span className="text-xs font-semibold text-[#687260]">Số lượt hiển thị:</span>
                                                <button
                                                    type="button"
                                                    aria-label={`Giảm lượt hiển thị giải ${award.name}`}
                                                    disabled={adjustingCode === award.code || Math.max(0, (actualDisplayCounts[award.code] || 0) + (winCountAdjustments[award.code] ?? award.winCountAdjustment)) === 0}
                                                    onClick={() => void adjustWinCount(award.code, -1)}
                                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d9ded3] text-[#53634d] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="min-w-8 text-center text-sm font-bold text-[#20251f]">
                                                    {Math.max(0, (actualDisplayCounts[award.code] || 0) + (winCountAdjustments[award.code] ?? award.winCountAdjustment)).toLocaleString('vi-VN')}
                                                </span>
                                                <button
                                                    type="button"
                                                    aria-label={`Tăng lượt hiển thị giải ${award.name}`}
                                                    disabled={adjustingCode === award.code}
                                                    onClick={() => void adjustWinCount(award.code, 1)}
                                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d9ded3] text-[#53634d] transition hover:bg-[#edf2e9] disabled:cursor-wait disabled:opacity-40"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="ml-auto flex shrink-0 gap-1">
                                            <button type="button" onClick={() => handleEdit(award)} className="rounded-lg px-3 py-2 text-xs font-semibold text-[#53634d] transition hover:bg-[#edf2e9]">Sửa</button>
                                            <button type="button" onClick={() => handleDelete(award.id)} className="rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50">Xóa</button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <section className="mt-8 rounded-3xl border border-[#d9ded3] bg-white p-5 shadow-[0_18px_45px_rgba(59,66,46,0.08)] sm:p-7">
                    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-semibold">Lịch sử mở hộp</h2>
                            <p className="mt-1 text-sm text-[#687260]">{historyTotal.toLocaleString('vi-VN')} lượt đã mở</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setHistoryRefreshKey((current) => current + 1)}
                            disabled={historyLoading}
                            className="flex items-center gap-2 rounded-xl border border-[#d9ded3] px-3 py-2 text-sm font-semibold text-[#53634d] transition hover:bg-[#f7f8f4] disabled:opacity-50"
                        >
                            <RefreshCw className={`h-4 w-4 ${historyLoading ? 'animate-spin' : ''}`} />
                            Làm mới
                        </button>
                    </header>

                    {historyError && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{historyError}</p>}

                    {historyLoading ? (
                        <p className="py-12 text-center text-sm text-[#687260]">Đang tải lịch sử...</p>
                    ) : spinHistory.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-[#d9ded3] px-5 py-10 text-center text-sm text-[#687260]">Chưa có lượt mở hộp nào.</p>
                    ) : (
                        <div className="space-y-3">
                            {spinHistory.map((spin) => {
                                const prize = spin.displayedAward || spin.selectedAward
                                return (
                                    <article key={spin.id} className="flex flex-col gap-4 rounded-2xl border border-[#e5e9e0] p-4 sm:flex-row sm:items-center">
                                        <Image
                                            src={prize.imageUrl || '/box.png'}
                                            alt={prize.name}
                                            width={76}
                                            height={76}
                                            unoptimized
                                            className="h-19 w-19 shrink-0 rounded-xl bg-[#f7f8f4] object-contain"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-[#20251f]">{prize.name}</h3>
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${spin.result === 'win' ? 'bg-emerald-100 text-emerald-800' : 'bg-[#eceee8] text-[#687260]'}`}>
                                                    {spin.result === 'win' ? 'Trúng' : 'Chưa trúng'}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#c48a3a]">Mã: {prize.code}</p>
                                            <p className="mt-1 line-clamp-2 text-sm text-[#687260]">{prize.description}</p>
                                            <p className="mt-1 text-xs text-[#687260]">
                                                Tỷ lệ: {prize.openRate === 0 ? '0%' : prize.openRate === 10 ? '100%' : prize.openRate === 5 ? '50%' : 'Không lưu'}
                                                {' · '}Thưởng thêm: {(prize.bonusBalance || 0).toLocaleString('vi-VN')}đ
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-emerald-700">
                                                Đã cộng: {(spin.bonusCredited || 0).toLocaleString('vi-VN')}đ
                                            </p>
                                            <p className="mt-2 text-sm font-semibold text-[#20251f]">
                                                {spin.user.name || 'Tài khoản'}{spin.user.email ? ` · ${spin.user.email}` : ''}
                                            </p>
                                            <p className="mt-1 break-all text-xs text-[#899281]">UID: {spin.user.uid}</p>
                                            <p className="mt-1 text-xs text-[#687260]">{spin.createdAt ? new Date(spin.createdAt).toLocaleString('vi-VN') : 'Không có thời gian'}</p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Xóa lượt mở hộp của ${spin.user.email || spin.user.uid}`}
                                            title="Xóa lượt mở hộp"
                                            disabled={deletingSpinId === spin.id}
                                            onClick={() => void deleteSpin(spin)}
                                            className="flex h-9 w-9 shrink-0 items-center justify-center self-end rounded-lg text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-40 sm:self-center"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </article>
                                )
                            })}
                        </div>
                    )}

                    <footer className="mt-5 flex items-center justify-between border-t border-[#e5e9e0] pt-4">
                        <button
                            type="button"
                            onClick={() => setHistoryPage((current) => Math.max(1, current - 1))}
                            disabled={historyLoading || historyPage <= 1}
                            className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-[#53634d] hover:bg-[#f7f8f4] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="h-4 w-4" /> Trước
                        </button>
                        <span className="text-xs text-[#687260]">Trang {historyPage} / {Math.max(1, Math.ceil(historyTotal / 50))}</span>
                        <button
                            type="button"
                            onClick={() => setHistoryPage((current) => current + 1)}
                            disabled={historyLoading || historyPage >= Math.ceil(historyTotal / 50)}
                            className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-[#53634d] hover:bg-[#f7f8f4] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Sau <ChevronRight className="h-4 w-4" />
                        </button>
                    </footer>
                </section>
            </div>
        </main>
    )
}

export default AdminBoxPage

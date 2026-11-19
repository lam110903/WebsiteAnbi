import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import connectDB from '@/lib/mongodb'
import TarotRound from '@/lib/models/tarotRound'
import WebUser from '@/lib/models/webUser'
import { isValidAdminSession } from '@/lib/adminSession'
import { getVietnamWeekStart } from '@/lib/tarotWeekly'

export const runtime = 'nodejs'

const requireAdmin = async () => {
    const cookieStore = await cookies()
    return isValidAdminSession(cookieStore.get('admin_session')?.value)
}

const getCurrentWeekQuery = (weekStart: Date) => ({
    $or: [
        { weekStart },
        { weekStart: { $exists: false }, createdAt: { $gte: weekStart } },
    ],
})

export async function GET() {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    try {
        await connectDB()
        const weekStart = getVietnamWeekStart()
        const rounds = await TarotRound.find(getCurrentWeekQuery(weekStart))
            .sort({ createdAt: -1 })
            .lean()
        const userUids = [...new Set(rounds.map((round) => round.userUid))]
        const users = userUids.length
            ? await WebUser.find({ uid: { $in: userUids } }).select('uid displayName nickname email').lean()
            : []
        const usersByUid = new Map(users.map((user) => [user.uid, user]))
        const latestRoundByUser = new Map<string, typeof rounds[number]>()

        for (const round of rounds) {
            if (!latestRoundByUser.has(round.userUid)) latestRoundByUser.set(round.userUid, round)
        }

        const data = [...latestRoundByUser.values()].map((round) => {
            const user = usersByUid.get(round.userUid)
            const openedIndices: number[] = Array.isArray(round.openedCardIndices)
                ? round.openedCardIndices.filter((index: unknown): index is number =>
                    typeof index === 'number' && Number.isInteger(index)
                )
                : []
            const openedCardNumbers = [...new Set(openedIndices)]
                .sort((a, b) => a - b)
                .map((index) => index + 1)

            return {
                uid: round.userUid,
                name: user?.displayName || user?.nickname || user?.email || round.userUid,
                email: user?.email || '',
                openedCount: Math.max(round.openedCount || 0, openedCardNumbers.length),
                openedCardNumbers,
                shuffledAt: round.createdAt,
            }
        })

        return NextResponse.json({ success: true, data, weekStart: weekStart.toISOString() })
    } catch (error) {
        console.error('Không thể tải tiến trình Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể tải tiến trình Tarot' }, { status: 500 })
    }
}

export async function DELETE(request: NextRequest) {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    try {
        const body = await request.json()
        const uid = typeof body.uid === 'string' ? body.uid.trim() : ''
        if (!uid) {
            return NextResponse.json({ success: false, error: 'Tài khoản không hợp lệ' }, { status: 400 })
        }

        await connectDB()
        const result = await TarotRound.deleteMany({
            userUid: uid,
            ...getCurrentWeekQuery(getVietnamWeekStart()),
        })
        if (result.deletedCount === 0) {
            return NextResponse.json({ success: false, error: 'Không tìm thấy lượt Tarot tuần này' }, { status: 404 })
        }

        return NextResponse.json({ success: true, deletedCount: result.deletedCount })
    } catch (error) {
        console.error('Không thể làm lại lượt Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể làm lại lượt Tarot' }, { status: 500 })
    }
}

import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import { getAuthUser } from '@/lib/firebaseAdmin'
import TarotCard, { type TarotCardType } from '@/lib/models/tarotCard'
import TarotRound from '@/lib/models/tarotRound'
import { getVietnamWeekStart } from '@/lib/tarotWeekly'

export const runtime = 'nodejs'

type PrizeForSchedule = {
    id: string
    openRate: 0 | 10 | 50 | 100
    type: TarotCardType
    position: number
}

const shuffle = <T,>(items: T[]) => {
    const shuffled = [...items]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
    }
    return shuffled
}

const createPrizeSchedule = (prizes: PrizeForSchedule[]) => {
    const schedule: Array<string | null> = Array.from({ length: 20 }, () => null)
    const guaranteedPrizes = shuffle(prizes.filter((prize) => prize.openRate === 100))
    const likelyPrizes = shuffle(prizes.filter((prize) => prize.openRate === 50))
    const lowChancePrizes = shuffle(prizes.filter((prize) => prize.openRate === 10))
    const finalPrizes = shuffle(prizes.filter((prize) => prize.openRate === 0))
    const place = (group: PrizeForSchedule[], start: number) => {
        group.forEach((prize, index) => {
            schedule[start + index] = prize.id
        })
    }

    place(guaranteedPrizes, 0)

    const lowerRateCount = likelyPrizes.length + lowChancePrizes.length + finalPrizes.length
    const likelyStart = Math.max(
        guaranteedPrizes.length,
        Math.min(6, 20 - lowerRateCount)
    )
    place(likelyPrizes, likelyStart)

    const lateStart = Math.max(
        likelyStart + likelyPrizes.length,
        20 - lowChancePrizes.length - finalPrizes.length
    )
    place(lowChancePrizes, lateStart)
    place(finalPrizes, lateStart + lowChancePrizes.length)

    return schedule
}

const serializeRoundState = (round: {
    _id: unknown
    createdAt?: Date | string
    openedCardIndices: number[]
    openedCardResults: Array<{
        cardIndex: number
        prizeId: string | null
        prizeName: string | null
        prizeImageUrl: string | null
        prizeType: 'special' | 'secondary' | 'default' | null
        prizeOpenRate: 0 | 10 | 50 | 100 | null
        prizePrice: number | null
        openedAt: Date | string
    }>
}) => ({
    roundId: String(round._id),
    createdAt: round.createdAt,
    openedCardIndices: Array.isArray(round.openedCardIndices) ? round.openedCardIndices : [],
    openedCardResults: Array.isArray(round.openedCardResults) ? round.openedCardResults : [],
})

export async function GET(request: NextRequest) {
    try {
        const authUser = await getAuthUser(request)
        if (!authUser) {
            return NextResponse.json({ success: false, error: 'Vui lòng đăng nhập' }, { status: 401 })
        }

        await connectDB()
        const weekStart = getVietnamWeekStart()
        const round = await TarotRound.findOne({
            userUid: authUser.uid,
            $or: [
                { weekStart },
                { weekStart: { $exists: false }, createdAt: { $gte: weekStart } },
            ],
        }).sort({ createdAt: -1 }).lean()

        return NextResponse.json({
            success: true,
            round: round ? serializeRoundState(round) : null,
            weekStart: weekStart.toISOString(),
        })
    } catch (error) {
        console.error('Không thể tải trạng thái Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể tải trạng thái Tarot' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const authUser = await getAuthUser(request)
        if (!authUser) {
            return NextResponse.json(
                { success: false, error: 'Vui lòng đăng nhập để xào bài' },
                { status: 401 }
            )
        }

        await connectDB()
        await TarotRound.collection.createIndex(
            { userUid: 1, weekStart: 1 },
            {
                unique: true,
                partialFilterExpression: { weekStart: { $type: 'date' } },
            }
        )
        const weekStart = getVietnamWeekStart()
        const existingRound = await TarotRound.findOne({
            userUid: authUser.uid,
            $or: [
                { weekStart },
                { weekStart: { $exists: false }, createdAt: { $gte: weekStart } },
            ],
        }).sort({ createdAt: -1 }).lean()
        if (existingRound) {
            return NextResponse.json({
                success: true,
                roundId: String(existingRound._id),
                round: serializeRoundState(existingRound),
                weekStart: weekStart.toISOString(),
                alreadyShuffled: true,
            })
        }

        const cards = await TarotCard.find({})
            .select('_id openRate type position')
            .sort({ type: 1, position: 1 })
            .lean()
        const schedule = createPrizeSchedule(cards.map((card) => ({
            id: String(card._id),
            openRate: card.openRate,
            type: card.type,
            position: card.position,
        })))
        let round
        try {
            round = await TarotRound.create({
                userUid: authUser.uid,
                weekStart,
                prizeSchedule: schedule,
            })
        } catch (error) {
            const mongoError = error as { code?: number }
            if (mongoError.code !== 11000) throw error

            const existing = await TarotRound.findOne({ userUid: authUser.uid, weekStart }).lean()
            if (!existing) throw error
            return NextResponse.json({
                success: true,
                roundId: String(existing._id),
                round: serializeRoundState(existing),
                weekStart: weekStart.toISOString(),
                alreadyShuffled: true,
            })
        }

        return NextResponse.json({
            success: true,
            roundId: String(round._id),
            weekStart: weekStart.toISOString(),
        }, { status: 201 })
    } catch (error) {
        console.error('Không thể tạo lượt chơi Tarot:', error)
        return NextResponse.json(
            { success: false, error: 'Không thể bắt đầu lượt chơi Tarot' },
            { status: 500 }
        )
    }
}

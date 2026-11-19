import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/mongodb'
import { getAuthUser } from '@/lib/firebaseAdmin'
import TarotCard from '@/lib/models/tarotCard'
import TarotRound from '@/lib/models/tarotRound'
import WebUser from '@/lib/models/webUser'
import { getVietnamWeekStart } from '@/lib/tarotWeekly'

export const runtime = 'nodejs'

const TAROT_OPEN_FEE = 50_000

export async function POST(request: NextRequest) {
    try {
        const authUser = await getAuthUser(request)
        if (!authUser) {
            return NextResponse.json(
                { success: false, error: 'Vui lòng đăng nhập để mở lá bài' },
                { status: 401 }
            )
        }

        await connectDB()
        const body = await request.json()
        const roundId = String(body.roundId || '')
        const cardIndex = Number(body.cardIndex)
        if (!mongoose.isValidObjectId(roundId) || !Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= 20) {
            return NextResponse.json(
                { success: false, error: 'Thông tin lá bài không hợp lệ' },
                { status: 400 }
            )
        }

        const round = await TarotRound.findOne({ _id: roundId, userUid: authUser.uid })
        if (!round) {
            return NextResponse.json(
                { success: false, error: 'Không tìm thấy lượt chơi Tarot' },
                { status: 404 }
            )
        }
        const weekStart = getVietnamWeekStart()
        const roundWeekStart = round.weekStart || round.createdAt
        if (roundWeekStart < weekStart) {
            return NextResponse.json(
                { success: false, error: 'Lượt chơi đã kết thúc. Vui lòng xào bài ở tuần mới.' },
                { status: 409 }
            )
        }

        const openNumber = round.openedCount
        if (openNumber >= 20 || round.openedCardIndices.includes(cardIndex)) {
            return NextResponse.json(
                { success: false, error: 'Lá bài này đã được mở hoặc lượt chơi đã kết thúc' },
                { status: 409 }
            )
        }

        const claimedRound = await TarotRound.findOneAndUpdate(
            {
                _id: round._id,
                userUid: authUser.uid,
                openedCount: openNumber,
                openedCardIndices: { $ne: cardIndex },
            },
            {
                $inc: { openedCount: 1 },
                $addToSet: { openedCardIndices: cardIndex },
            },
            { new: true }
        )
        if (!claimedRound) {
            return NextResponse.json(
                { success: false, error: 'Lá bài đang được xử lý. Vui lòng thử lại.' },
                { status: 409 }
            )
        }

        const rollbackRoundClaim = async () => {
            await TarotRound.updateOne(
                { _id: round._id, userUid: authUser.uid, openedCount: openNumber + 1 },
                {
                    $inc: { openedCount: -1 },
                    $pull: { openedCardIndices: cardIndex },
                }
            )
        }

        const scheduledPrizeId = round.prizeSchedule[openNumber]
        let prize
        try {
            prize = scheduledPrizeId
                ? await TarotCard.findById(scheduledPrizeId).select('_id name imageUrl type openRate price').lean()
                : null
        } catch (error) {
            await rollbackRoundClaim()
            throw error
        }
        if (scheduledPrizeId && !prize) {
            await rollbackRoundClaim()
            return NextResponse.json(
                { success: false, error: 'Sản phẩm phần thưởng không còn tồn tại' },
                { status: 409 }
            )
        }

        const prizeAmount = Math.max(0, prize?.price || 0)
        const netBalanceChange = prizeAmount - TAROT_OPEN_FEE
        let account
        try {
            account = await WebUser.findOneAndUpdate(
                { uid: authUser.uid, balance: { $gte: TAROT_OPEN_FEE } },
                { $inc: { balance: netBalanceChange } },
                { new: true }
            )
        } catch (error) {
            await rollbackRoundClaim()
            throw error
        }
        if (!account) {
            await rollbackRoundClaim()
            const currentAccount = await WebUser.findOne({ uid: authUser.uid }).select('balance').lean()
            return NextResponse.json(
                {
                    success: false,
                    insufficientBalance: true,
                    balance: currentAccount?.balance || 0,
                    requiredAmount: TAROT_OPEN_FEE,
                    error: 'Số dư không đủ để mở lá bài',
                },
                { status: 402 }
            )
        }

        const previousBalance = account.balance - netBalanceChange
        const database = mongoose.connection.db
        if (database) {
            try {
                await database.collection('transactions').insertOne({
                    userId: authUser.uid,
                    type: 'debit',
                    amount: TAROT_OPEN_FEE,
                    service: 'tarot-card-opening',
                    previousBalance,
                    newBalance: previousBalance - TAROT_OPEN_FEE,
                    description: 'Phí mở lá bài Tarot',
                    timestamp: new Date(),
                    createdAt: new Date(),
                })
            } catch (error) {
                console.error('Không thể ghi lịch sử trừ phí mở lá Tarot:', error)
            }

            if (prizeAmount > 0 && prize) {
                try {
                    await database.collection('transactions').insertOne({
                        userId: authUser.uid,
                        type: 'credit',
                        amount: prizeAmount,
                        service: 'tarot-prize',
                        previousBalance: previousBalance - TAROT_OPEN_FEE,
                        newBalance: account.balance,
                        description: `Thưởng sản phẩm Tarot: ${prize.name}`,
                        timestamp: new Date(),
                        createdAt: new Date(),
                    })
                } catch (error) {
                    console.error('Không thể ghi lịch sử cộng thưởng Tarot:', error)
                }
            }
        }

        const openedAt = new Date()
        await TarotRound.updateOne(
            { _id: round._id, userUid: authUser.uid },
            {
                $push: {
                    openedCardResults: {
                        cardIndex,
                        prizeId: prize ? String(prize._id) : null,
                        prizeName: prize?.name || null,
                        prizeImageUrl: prize?.imageUrl || null,
                        prizeType: prize?.type || null,
                        prizeOpenRate: prize?.openRate ?? null,
                        prizePrice: prize?.price ?? null,
                        openedAt,
                    },
                },
            }
        )

        return NextResponse.json({
            success: true,
            chargedAmount: TAROT_OPEN_FEE,
            balance: account.balance,
            openedAt: openedAt.toISOString(),
            prize: prize ? {
                id: String(prize._id),
                name: prize.name,
                imageUrl: prize.imageUrl,
                type: prize.type,
                openRate: prize.openRate,
                price: prize.price,
            } : null,
        })
    } catch (error) {
        console.error('Không thể trừ phí mở lá bài Tarot:', error)
        return NextResponse.json(
            { success: false, error: 'Không thể mở lá bài. Vui lòng thử lại.' },
            { status: 500 }
        )
    }
}

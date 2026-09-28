import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/mongodb'
import BoxAward from '@/lib/models/boxAward'
import BoxSpin from '@/lib/models/boxSpin'
import WebUser from '@/lib/models/webUser'
import { getAuthUser } from '@/lib/firebaseAdmin'

export const runtime = 'nodejs'
const BOX_OPEN_FEE = 30_000

const snapshotAward = (award: {
    code: string
    name: string
    description: string
    imageUrl: string
    bonusBalance: number
    openRate: number
}) => ({
    code: award.code,
    name: award.name,
    description: award.description,
    imageUrl: award.imageUrl,
    bonusBalance: award.bonusBalance,
    openRate: award.openRate,
})

const toDisplayAward = (award: {
    _id: mongoose.Types.ObjectId
    code: string
    name: string
    description: string
    imageUrl: string
    openRate: number
}) => ({
    id: String(award._id),
    code: award.code,
    title: award.name,
    description: award.description,
    image: award.imageUrl,
    openRate: award.openRate,
})

export async function GET(request: NextRequest) {
    try {
        await connectDB()
        const authUser = await getAuthUser(request)
        const [history, userSpinCount, displayedAwardGroups, awards] = await Promise.all([
            authUser
                ? BoxSpin.find({ userUid: authUser.uid }).sort({ createdAt: -1 }).limit(20).lean()
                : Promise.resolve([]),
            authUser ? BoxSpin.countDocuments({ userUid: authUser.uid }) : Promise.resolve(0),
            BoxSpin.aggregate([
                {
                    $group: {
                        _id: { $ifNull: ['$displayedAward.code', '$award.code'] },
                        count: { $sum: 1 },
                    },
                },
            ]),
            BoxAward.find({}).select('code winCountAdjustment').lean(),
        ])
        const awardSpinCounts = Object.fromEntries(
            displayedAwardGroups
                .filter((group) => typeof group._id === 'string')
                .map((group) => [group._id, group.count])
        ) as Record<string, number>
        for (const award of awards) {
            if (award.code) {
                awardSpinCounts[award.code] = Math.max(
                    0,
                    (awardSpinCounts[award.code] || 0) + (award.winCountAdjustment || 0)
                )
            }
        }
        const totalSpins = Object.values(awardSpinCounts).reduce((total, count) => total + count, 0)

        return NextResponse.json({
            success: true,
            history,
            userSpinCount,
            totalSpins,
            awardSpinCounts,
            authenticated: Boolean(authUser),
        })
    } catch (error) {
        console.error('Lỗi lấy lịch sử mở hộp:', error)
        return NextResponse.json({ success: false, error: 'Không thể tải lịch sử mở hộp' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const authUser = await getAuthUser(request)
        if (!authUser) {
            return NextResponse.json({ success: false, error: 'Vui lòng đăng nhập để mở hộp' }, { status: 401 })
        }

        const body = await request.json()
        const selectedAwardId = String(body.selectedAwardId || '')
        if (!mongoose.isValidObjectId(selectedAwardId)) {
            return NextResponse.json({ success: false, error: 'Giải thưởng không hợp lệ' }, { status: 400 })
        }

        await connectDB()
        const selectedAward = await BoxAward.findById(selectedAwardId).lean()
        if (!selectedAward) {
            return NextResponse.json({ success: false, error: 'Không tìm thấy giải thưởng' }, { status: 404 })
        }

        const didWin = Math.random() < selectedAward.openRate / 10
        let displayedAward = null
        let missAward: typeof selectedAward | null = null

        if (didWin) {
            displayedAward = snapshotAward(selectedAward)
        } else {
            const eligibleAwards = await BoxAward.find({ openRate: { $in: [5, 10] } }).lean()
            if (eligibleAwards.length > 0) {
                missAward = eligibleAwards[Math.floor(Math.random() * eligibleAwards.length)]
                displayedAward = snapshotAward(missAward)
            }
        }

        const account = await WebUser.findOneAndUpdate(
            { uid: authUser.uid, balance: { $gte: BOX_OPEN_FEE } },
            { $inc: { balance: -BOX_OPEN_FEE } },
            { new: true }
        )
        if (!account) {
            const currentAccount = await WebUser.findOne({ uid: authUser.uid }).select('balance').lean()
            return NextResponse.json({
                success: false,
                insufficientBalance: true,
                balance: currentAccount?.balance || 0,
                requiredAmount: BOX_OPEN_FEE,
                error: 'Số dư không đủ để mở hộp',
            }, { status: 402 })
        }

        const bonusAward = didWin ? selectedAward : missAward
        const bonusAmount = Math.max(0, bonusAward?.bonusBalance || 0)
        let balanceAfterOpen = account.balance
        if (bonusAmount > 0) {
            try {
                const creditedAccount = await WebUser.findOneAndUpdate(
                    { uid: authUser.uid },
                    { $inc: { balance: bonusAmount } },
                    { new: true }
                )
                if (!creditedAccount) throw new Error('Không tìm thấy tài khoản để cộng thưởng')
                balanceAfterOpen = creditedAccount.balance
            } catch (error) {
                await WebUser.updateOne({ uid: authUser.uid }, { $inc: { balance: BOX_OPEN_FEE } })
                throw error
            }
        }

        let spin
        try {
            spin = await BoxSpin.create({
                userUid: authUser.uid,
                result: didWin ? 'win' : 'miss',
                award: snapshotAward(selectedAward),
                displayedAward,
                bonusCredited: bonusAmount,
            })
        } catch (error) {
            await WebUser.updateOne(
                { uid: authUser.uid },
                { $inc: { balance: BOX_OPEN_FEE - bonusAmount } }
            )
            throw error
        }

        const database = mongoose.connection.db
        if (database) {
            try {
                await database.collection('transactions').insertOne({
                    userId: authUser.uid,
                    type: 'debit',
                    amount: BOX_OPEN_FEE,
                    service: 'box-opening',
                    previousBalance: account.balance + BOX_OPEN_FEE,
                    newBalance: account.balance,
                    description: 'Phí mở hộp quà',
                    timestamp: new Date(),
                    createdAt: new Date(),
                })
            } catch (error) {
                console.error('Không thể ghi lịch sử trừ phí mở hộp:', error)
            }

            if (bonusAmount > 0) {
                try {
                    await database.collection('transactions').insertOne({
                        userId: authUser.uid,
                        type: 'credit',
                        amount: bonusAmount,
                        service: 'box-prize',
                        previousBalance: account.balance,
                        newBalance: balanceAfterOpen,
                        description: `Thưởng giải hiển thị: ${bonusAward?.name || selectedAward.name}`,
                        timestamp: new Date(),
                        createdAt: new Date(),
                    })
                } catch (error) {
                    console.error('Không thể ghi lịch sử cộng thưởng hộp quà:', error)
                }
            }
        }

        return NextResponse.json({
            success: true,
            result: spin.result,
            missAward: missAward ? toDisplayAward(missAward) : null,
            historyItem: spin,
            chargedAmount: BOX_OPEN_FEE,
            bonusAmount,
            balance: balanceAfterOpen,
        })
    } catch (error) {
        console.error('Lỗi ghi nhận lượt mở hộp:', error)
        return NextResponse.json({ success: false, error: 'Không thể ghi nhận lượt mở hộp' }, { status: 500 })
    }
}
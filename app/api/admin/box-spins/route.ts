import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/mongodb'
import BoxAward from '@/lib/models/boxAward'
import BoxSpin from '@/lib/models/boxSpin'
import WebUser from '@/lib/models/webUser'

export const runtime = 'nodejs'
const PAGE_SIZE = 50

export async function GET(request: NextRequest) {
    try {
        await connectDB()
        const requestedPage = Number(request.nextUrl.searchParams.get('page') || 1)
        const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
        const [records, totalRecords, displayedAwardGroups, awards] = await Promise.all([
            BoxSpin.find({}).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
            BoxSpin.countDocuments(),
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

        const userUids = [...new Set(records.map((record) => record.userUid))]
        const users = userUids.length
            ? await WebUser.find({ uid: { $in: userUids } }).select('uid email displayName nickname').lean()
            : []
        const usersByUid = new Map(users.map((user) => [user.uid, user]))
        const actualDisplayCounts = Object.fromEntries(
            displayedAwardGroups
                .filter((group) => typeof group._id === 'string')
                .map((group) => [group._id, group.count])
        ) as Record<string, number>
        const winCountAdjustments = Object.fromEntries(
            awards.map((award) => [award.code, award.winCountAdjustment || 0])
        ) as Record<string, number>
        const history = records.map((record) => {
            const user = usersByUid.get(record.userUid)
            return {
                id: String(record._id),
                result: record.result,
                bonusCredited: record.bonusCredited || 0,
                selectedAward: record.award,
                displayedAward: record.displayedAward || record.award,
                user: {
                    uid: record.userUid,
                    name: user?.displayName || user?.nickname || '',
                    email: user?.email || '',
                },
                createdAt: record.createdAt,
            }
        })

        return NextResponse.json({
            success: true,
            history,
            totalRecords,
            page,
            pageSize: PAGE_SIZE,
            actualDisplayCounts,
            winCountAdjustments,
        })
    } catch (error) {
        console.error('Lỗi lấy lịch sử mở hộp quản trị:', error)
        return NextResponse.json({ success: false, error: 'Không thể tải lịch sử mở hộp' }, { status: 500 })
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const id = request.nextUrl.searchParams.get('id') || ''
        if (!mongoose.isValidObjectId(id)) {
            return NextResponse.json({ success: false, error: 'Lượt mở hộp không hợp lệ' }, { status: 400 })
        }

        await connectDB()
        const result = await BoxSpin.deleteOne({ _id: id })
        if (result.deletedCount === 0) {
            return NextResponse.json({ success: false, error: 'Không tìm thấy lượt mở hộp' }, { status: 404 })
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Lỗi xóa lịch sử mở hộp:', error)
        return NextResponse.json({ success: false, error: 'Không thể xóa lượt mở hộp' }, { status: 500 })
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json()
        const code = String(body.code || '').trim()
        const delta = Number(body.delta)
        if (!code || (delta !== 1 && delta !== -1)) {
            return NextResponse.json({ success: false, error: 'Thông tin điều chỉnh không hợp lệ' }, { status: 400 })
        }

        await connectDB()
        const award = await BoxAward.findOne({ code }).select('_id code winCountAdjustment').lean()
        if (!award) {
            return NextResponse.json({ success: false, error: 'Không tìm thấy giải thưởng' }, { status: 404 })
        }

        const displayedAwardGroup = await BoxSpin.aggregate([
            {
                $match: {
                    $expr: { $eq: [{ $ifNull: ['$displayedAward.code', '$award.code'] }, code] },
                },
            },
            { $count: 'count' },
        ])
        const actualDisplays = displayedAwardGroup[0]?.count || 0
        const currentAdjustment = award.winCountAdjustment || 0
        const currentDisplayCount = Math.max(0, actualDisplays + currentAdjustment)
        if (delta < 0 && currentDisplayCount === 0) {
            return NextResponse.json({ success: false, error: 'Số lượt hiển thị đã là 0' }, { status: 400 })
        }

        await BoxAward.collection.updateOne(
            { _id: award._id },
            [{
                $set: {
                    winCountAdjustment: {
                        $max: [-actualDisplays, { $add: [{ $ifNull: ['$winCountAdjustment', 0] }, delta] }],
                    },
                },
            }]
        )

        return NextResponse.json({
            success: true,
            displayCount: Math.max(0, currentDisplayCount + delta),
        })
    } catch (error) {
        console.error('Lỗi điều chỉnh số lượt hiển thị:', error)
        return NextResponse.json({ success: false, error: 'Không thể điều chỉnh số lượt hiển thị' }, { status: 500 })
    }
}
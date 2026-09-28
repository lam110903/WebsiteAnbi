import { NextRequest, NextResponse } from 'next/server'
import { v2 as cloudinary } from 'cloudinary'
import connectDB from '@/lib/mongodb'
import BoxAward from '@/lib/models/boxAward'

export const runtime = 'nodejs'

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
})

type CloudinaryResult = {
    secure_url: string
    public_id: string
}

const generateAwardCode = async () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

    for (let attempt = 0; attempt < 10; attempt += 1) {
        const randomPart = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
        const code = `BOX-${randomPart}`
        const exists = await BoxAward.exists({ code })
        if (!exists) return code
    }

    throw new Error('Không thể tạo mã giải thưởng duy nhất')
}

const uploadImage = async (file: File) => {
    const buffer = Buffer.from(await file.arrayBuffer())

    return new Promise<CloudinaryResult>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'box-awards',
                resource_type: 'image',
                public_id: `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9-_]/g, '-')}`,
            },
            (error, result) => {
                if (error) reject(error)
                else if (result?.secure_url && result.public_id) resolve(result as CloudinaryResult)
                else reject(new Error('Cloudinary không trả về URL ảnh'))
            }
        )

        stream.end(buffer)
    })
}

const deleteImage = async (publicId: string) => {
    if (!publicId) return
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    } catch (error) {
        console.warn('Không thể xóa ảnh Cloudinary:', error)
    }
}

const readBonusBalance = (value: FormDataEntryValue | null) => {
    const amount = Number(value || 0)
    return Number.isFinite(amount) && amount >= 0 ? Math.floor(amount) : null
}

const readOpenRate = (value: FormDataEntryValue | null) => {
    const rate = Number(value ?? 5)
    return [0, 5, 10].includes(rate) ? rate : null
}

export async function GET() {
    try {
        await connectDB()
        const awards = await BoxAward.find({}).sort({ createdAt: -1 }).lean()

        // Backfill codes for awards created before the code field existed.
        for (const award of awards) {
            if (!award.code) {
                await BoxAward.updateOne({ _id: award._id }, { $set: { code: await generateAwardCode() } })
            }
        }

        const awardsWithCodes = await BoxAward.find({}).sort({ createdAt: -1 }).lean()
        return NextResponse.json({ success: true, data: awardsWithCodes })
    } catch (error) {
        console.error('Lỗi lấy giải thưởng:', error)
        return NextResponse.json({ success: false, error: 'Không thể lấy danh sách giải thưởng' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectDB()
        const formData = await request.formData()
        const name = String(formData.get('name') || '').trim()
        const description = String(formData.get('description') || '').trim()
        const bonusBalance = readBonusBalance(formData.get('bonusBalance'))
        const openRate = readOpenRate(formData.get('openRate'))
        const file = formData.get('file')

        if (!name || !description || bonusBalance === null || openRate === null || !(file instanceof File)) {
            return NextResponse.json({ success: false, error: 'Tên, mô tả và ảnh là bắt buộc' }, { status: 400 })
        }
        if (!file.type.startsWith('image/')) {
            return NextResponse.json({ success: false, error: 'File phải là hình ảnh' }, { status: 400 })
        }

        const uploaded = await uploadImage(file)
        const award = await BoxAward.create({
            code: await generateAwardCode(),
            name,
            description,
            bonusBalance,
            openRate,
            imageUrl: uploaded.secure_url,
            cloudinaryPublicId: uploaded.public_id,
        })

        return NextResponse.json({ success: true, data: award }, { status: 201 })
    } catch (error) {
        console.error('Lỗi thêm giải thưởng:', error)
        return NextResponse.json({ success: false, error: 'Không thể thêm giải thưởng' }, { status: 500 })
    }
}

export async function PUT(request: NextRequest) {
    try {
        await connectDB()
        const formData = await request.formData()
        const id = String(formData.get('id') || '')
        const name = String(formData.get('name') || '').trim()
        const description = String(formData.get('description') || '').trim()
        const bonusBalance = readBonusBalance(formData.get('bonusBalance'))
        const openRate = readOpenRate(formData.get('openRate'))
        const file = formData.get('file')

        if (!id || !name || !description || bonusBalance === null || openRate === null) {
            return NextResponse.json({ success: false, error: 'ID, tên và mô tả là bắt buộc' }, { status: 400 })
        }

        const award = await BoxAward.findById(id)
        if (!award) return NextResponse.json({ success: false, error: 'Không tìm thấy giải thưởng' }, { status: 404 })

        award.name = name
        award.description = description
        award.bonusBalance = bonusBalance
        award.openRate = openRate

        if (file instanceof File && file.size > 0) {
            if (!file.type.startsWith('image/')) {
                return NextResponse.json({ success: false, error: 'File phải là hình ảnh' }, { status: 400 })
            }
            const uploaded = await uploadImage(file)
            await deleteImage(award.cloudinaryPublicId)
            award.imageUrl = uploaded.secure_url
            award.cloudinaryPublicId = uploaded.public_id
        }

        await award.save()
        return NextResponse.json({ success: true, data: award })
    } catch (error) {
        console.error('Lỗi cập nhật giải thưởng:', error)
        return NextResponse.json({ success: false, error: 'Không thể cập nhật giải thưởng' }, { status: 500 })
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await connectDB()
        const id = new URL(request.url).searchParams.get('id')
        if (!id) return NextResponse.json({ success: false, error: 'ID là bắt buộc' }, { status: 400 })

        const award = await BoxAward.findById(id)
        if (!award) return NextResponse.json({ success: false, error: 'Không tìm thấy giải thưởng' }, { status: 404 })

        await deleteImage(award.cloudinaryPublicId)
        await BoxAward.deleteOne({ _id: id })
        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Lỗi xóa giải thưởng:', error)
        return NextResponse.json({ success: false, error: 'Không thể xóa giải thưởng' }, { status: 500 })
    }
}

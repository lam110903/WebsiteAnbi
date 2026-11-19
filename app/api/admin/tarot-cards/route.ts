import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { v2 as cloudinary } from 'cloudinary'
import mongoose from 'mongoose'
import { randomInt } from 'node:crypto'
import connectDB from '@/lib/mongodb'
import TarotCard, { type TarotCardType } from '@/lib/models/tarotCard'
import { isValidAdminSession } from '@/lib/adminSession'

export const runtime = 'nodejs'

const MAX_CARDS = 20
const MAX_IMAGE_SIZE = 8 * 1024 * 1024
const ALLOWED_OPEN_RATES = [0, 10, 50, 100]
const ALLOWED_TYPES: TarotCardType[] = ['special', 'secondary', 'default']

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
})

type CloudinaryImage = {
    secure_url: string
    public_id: string
}

const requireAdmin = async () => {
    const cookieStore = await cookies()
    return isValidAdminSession(cookieStore.get('admin_session')?.value)
}

const generateUniqueProductCode = async () => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        const code = String(randomInt(100000, 1000000))
        if (!(await TarotCard.exists({ code }))) return code
    }

    throw new Error('Không thể tạo mã sản phẩm Tarot duy nhất')
}

const isDuplicateProductCodeError = (error: unknown) => {
    if (typeof error !== 'object' || error === null) return false
    const mongoError = error as { code?: unknown; keyPattern?: Record<string, unknown> }
    return mongoError.code === 11000 && Boolean(mongoError.keyPattern?.code)
}

const createTarotCardWithCode = async (cardData: Record<string, unknown>) => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const code = await generateUniqueProductCode()
        try {
            return await TarotCard.create({ ...cardData, code })
        } catch (error) {
            if (!isDuplicateProductCodeError(error) || attempt === 9) throw error
        }
    }

    throw new Error('Không thể tạo mã sản phẩm Tarot duy nhất')
}

const ensureExistingCardsHaveCodes = async () => {
    const cardsWithoutCodes = await TarotCard.find({
        $or: [{ code: { $exists: false } }, { code: { $not: /^\d{6}$/ } }],
    }).select('_id').lean()

    for (const card of cardsWithoutCodes) {
        for (let attempt = 0; attempt < 10; attempt += 1) {
            const code = await generateUniqueProductCode()
            try {
                const result = await TarotCard.updateOne(
                    { _id: card._id, $or: [{ code: { $exists: false } }, { code: { $not: /^\d{6}$/ } }] },
                    { $set: { code } }
                )
                if (result.modifiedCount > 0) break
                break
            } catch (error) {
                if (!isDuplicateProductCodeError(error) || attempt === 9) throw error
            }
        }
    }
}

const uploadImage = async (file: File): Promise<CloudinaryImage> => {
    const buffer = Buffer.from(await file.arrayBuffer())

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: 'tarot-cards', resource_type: 'image' },
            (error, result) => {
                if (error) reject(error)
                else if (result?.secure_url && result.public_id) {
                    resolve({ secure_url: result.secure_url, public_id: result.public_id })
                } else {
                    reject(new Error('Cloudinary không trả về thông tin ảnh'))
                }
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
        console.error('Không thể xóa ảnh Tarot trên Cloudinary:', error)
    }
}

const parseForm = (formData: FormData) => {
    const name = String(formData.get('name') || '').trim()
    const rawPrice = formData.get('price')
    const rawOpenRate = formData.get('openRate')
    const priceValue = Number(rawPrice)
    const openRateValue = Number(rawOpenRate)
    const typeValue = String(formData.get('type') || '')

    if (!name || name.length > 120) {
        return { error: 'Tên sản phẩm là bắt buộc và tối đa 120 ký tự' } as const
    }
    if (rawPrice === null || String(rawPrice).trim() === '' || !Number.isSafeInteger(priceValue) || priceValue < 0) {
        return { error: 'Giá tiền phải là số nguyên không âm' } as const
    }
    if (rawOpenRate === null || !ALLOWED_OPEN_RATES.includes(openRateValue)) {
        return { error: 'Tỷ lệ mở phải là 0%, 10%, 50% hoặc 100%' } as const
    }
    if (!ALLOWED_TYPES.includes(typeValue as TarotCardType)) {
        return { error: 'Loại giải thưởng không hợp lệ' } as const
    }

    return {
        value: {
            name,
            price: priceValue,
            openRate: openRateValue as 0 | 10 | 50 | 100,
            type: typeValue as TarotCardType,
        },
    } as const
}

const validateTypeLimit = async (type: TarotCardType, excludeId?: string) => {
    const query = excludeId ? { type, _id: { $ne: excludeId } } : { type }
    const count = await TarotCard.countDocuments(query)

    if (type === 'special' && count >= 1) return 'Chỉ được có một sản phẩm đặc biệt'
    if (type === 'secondary' && count >= 4) return 'Chỉ được có tối đa bốn sản phẩm phụ'
    return null
}

const serializeCard = (card: {
    _id: mongoose.Types.ObjectId
    code?: string
    name: string
    price: number
    openRate: number
    type: TarotCardType
    position: number
    imageUrl: string
    createdAt?: Date
}) => ({
    id: String(card._id),
    code: card.code || '',
    name: card.name,
    price: card.price,
    openRate: card.openRate,
    type: card.type,
    position: card.position,
    imageUrl: card.imageUrl,
    createdAt: card.createdAt,
})

export async function GET() {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    try {
        await connectDB()
        await ensureExistingCardsHaveCodes()
        const cards = await TarotCard.find({}).sort({ position: 1 }).lean()
        return NextResponse.json({ success: true, data: cards.map((card) => serializeCard(card)) })
    } catch (error) {
        console.error('Không thể tải danh sách Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể tải danh sách Tarot' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    let uploadedImage: CloudinaryImage | null = null
    try {
        await connectDB()
        const formData = await request.formData()
        const parsed = parseForm(formData)
        if ('error' in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

        const file = formData.get('image')
        if (!(file instanceof File) || file.size === 0) {
            return NextResponse.json({ success: false, error: 'Vui lòng chọn ảnh sản phẩm' }, { status: 400 })
        }
        if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_SIZE) {
            return NextResponse.json({ success: false, error: 'Ảnh phải là định dạng hình ảnh và không quá 8 MB' }, { status: 400 })
        }

        const cardCount = await TarotCard.countDocuments({})
        if (cardCount >= MAX_CARDS) {
            return NextResponse.json({ success: false, error: 'Đã đạt giới hạn 20 sản phẩm Tarot' }, { status: 409 })
        }

        const typeError = await validateTypeLimit(parsed.value.type)
        if (typeError) return NextResponse.json({ success: false, error: typeError }, { status: 409 })

        const existingPositions = await TarotCard.distinct('position')
        const position = Array.from({ length: MAX_CARDS }, (_, index) => index + 1)
            .find((slot) => !existingPositions.includes(slot))
        if (!position) {
            return NextResponse.json({ success: false, error: 'Không còn vị trí trống trong bộ Tarot' }, { status: 409 })
        }

        uploadedImage = await uploadImage(file)
        const cardData = {
            ...parsed.value,
            position,
            imageUrl: uploadedImage.secure_url,
            cloudinaryPublicId: uploadedImage.public_id,
        }
        const card = await createTarotCardWithCode(cardData)

        return NextResponse.json({ success: true, data: serializeCard(card) }, { status: 201 })
    } catch (error) {
        if (uploadedImage) await deleteImage(uploadedImage.public_id)
        console.error('Không thể thêm sản phẩm Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể thêm sản phẩm Tarot' }, { status: 500 })
    }
}

export async function PUT(request: NextRequest) {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    let uploadedImage: CloudinaryImage | null = null
    try {
        await connectDB()
        const formData = await request.formData()
        const id = String(formData.get('id') || '')
        if (!mongoose.isValidObjectId(id)) {
            return NextResponse.json({ success: false, error: 'ID sản phẩm không hợp lệ' }, { status: 400 })
        }

        const parsed = parseForm(formData)
        if ('error' in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

        const card = await TarotCard.findById(id)
        if (!card) return NextResponse.json({ success: false, error: 'Không tìm thấy sản phẩm Tarot' }, { status: 404 })

        const typeError = await validateTypeLimit(parsed.value.type, id)
        if (typeError) return NextResponse.json({ success: false, error: typeError }, { status: 409 })

        const file = formData.get('image')
        if (file instanceof File && file.size > 0) {
            if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_SIZE) {
                return NextResponse.json({ success: false, error: 'Ảnh phải là định dạng hình ảnh và không quá 8 MB' }, { status: 400 })
            }
            uploadedImage = await uploadImage(file)
        }

        const previousPublicId = card.cloudinaryPublicId
        Object.assign(card, parsed.value)
        if (uploadedImage) {
            card.imageUrl = uploadedImage.secure_url
            card.cloudinaryPublicId = uploadedImage.public_id
        }
        await card.save()

        if (uploadedImage && previousPublicId) await deleteImage(previousPublicId)
        return NextResponse.json({ success: true, data: serializeCard(card) })
    } catch (error) {
        if (uploadedImage) await deleteImage(uploadedImage.public_id)
        console.error('Không thể cập nhật sản phẩm Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể cập nhật sản phẩm Tarot' }, { status: 500 })
    }
}

export async function DELETE(request: NextRequest) {
    if (!(await requireAdmin())) {
        return NextResponse.json({ success: false, error: 'Không có quyền truy cập' }, { status: 401 })
    }

    try {
        await connectDB()
        const id = request.nextUrl.searchParams.get('id') || ''
        if (!mongoose.isValidObjectId(id)) {
            return NextResponse.json({ success: false, error: 'ID sản phẩm không hợp lệ' }, { status: 400 })
        }

        const card = await TarotCard.findById(id)
        if (!card) return NextResponse.json({ success: false, error: 'Không tìm thấy sản phẩm Tarot' }, { status: 404 })

        await TarotCard.deleteOne({ _id: id })
        await deleteImage(card.cloudinaryPublicId)
        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Không thể xóa sản phẩm Tarot:', error)
        return NextResponse.json({ success: false, error: 'Không thể xóa sản phẩm Tarot' }, { status: 500 })
    }
}

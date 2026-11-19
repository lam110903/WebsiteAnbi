import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import TarotCard from '@/lib/models/tarotCard'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        await connectDB()
        const cards = await TarotCard.find({})
            .select('name type position imageUrl openRate')
            .sort({ type: 1, position: 1 })
            .lean()

        return NextResponse.json(
            {
                success: true,
                data: cards.map((card) => ({
                    id: String(card._id),
                    name: card.name,
                    type: card.type,
                    position: card.position,
                    imageUrl: card.imageUrl,
                    openRate: card.openRate,
                })),
            },
            { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        )
    } catch (error) {
        console.error('Không thể tải giải thưởng Tarot:', error)
        return NextResponse.json(
            { success: false, error: 'Không thể tải giải thưởng Tarot' },
            { status: 500 }
        )
    }
}

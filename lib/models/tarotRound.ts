import mongoose, { Schema, type Document } from 'mongoose'

export interface ITarotRound extends Document {
    userUid: string
    weekStart?: Date
    prizeSchedule: Array<string | null>
    openedCount: number
    openedCardIndices: number[]
    openedCardResults: Array<{
        cardIndex: number
        prizeId: string | null
        prizeName: string | null
        prizeImageUrl: string | null
        prizeType: 'special' | 'secondary' | 'default' | null
        prizeOpenRate: 0 | 10 | 50 | 100 | null
        prizePrice: number | null
        openedAt: Date
    }>
    createdAt: Date
    updatedAt: Date
}

const TarotRoundSchema = new Schema<ITarotRound>(
    {
        userUid: { type: String, required: true, index: true },
        weekStart: { type: Date },
        prizeSchedule: { type: [String], required: true },
        openedCount: { type: Number, required: true, default: 0 },
        openedCardIndices: { type: [Number], required: true, default: [] },
        openedCardResults: {
            type: [{
                cardIndex: { type: Number, required: true },
                prizeId: { type: String, default: null },
                prizeName: { type: String, default: null },
                prizeImageUrl: { type: String, default: null },
                prizeType: { type: String, enum: ['special', 'secondary', 'default', null], default: null },
                prizeOpenRate: { type: Number, enum: [0, 10, 50, 100, null], default: null },
                prizePrice: { type: Number, default: null },
                openedAt: { type: Date, required: true, default: Date.now },
            }],
            required: true,
            default: [],
        },
    },
    { timestamps: true }
)

TarotRoundSchema.index(
    { userUid: 1, weekStart: 1 },
    {
        unique: true,
        partialFilterExpression: { weekStart: { $type: 'date' } },
    }
)

const TarotRound =
    mongoose.models.TarotRound || mongoose.model<ITarotRound>('TarotRound', TarotRoundSchema)

export default TarotRound

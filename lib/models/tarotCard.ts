import mongoose, { Document, Schema } from 'mongoose'

export type TarotCardType = 'special' | 'secondary' | 'default'
export type TarotOpenRate = 0 | 10 | 50 | 100

export interface ITarotCard extends Document {
    code?: string
    name: string
    price: number
    openRate: TarotOpenRate
    type: TarotCardType
    position: number
    imageUrl: string
    cloudinaryPublicId: string
    createdAt?: Date
    updatedAt?: Date
}

const TarotCardSchema = new Schema<ITarotCard>(
    {
        code: { type: String, trim: true, match: /^\d{6}$/ },
        name: { type: String, required: true, trim: true, maxlength: 120 },
        price: { type: Number, required: true, min: 0 },
        openRate: { type: Number, required: true, enum: [0, 10, 50, 100], default: 10 },
        type: { type: String, required: true, enum: ['special', 'secondary', 'default'], default: 'default' },
        position: { type: Number, required: true, min: 1, max: 20, unique: true },
        imageUrl: { type: String, required: true },
        cloudinaryPublicId: { type: String, required: true },
    },
    { timestamps: true }
)

TarotCardSchema.index(
    { code: 1 },
    { unique: true, partialFilterExpression: { code: { $type: 'string' } } }
)

const TarotCard = mongoose.models.TarotCard || mongoose.model<ITarotCard>('TarotCard', TarotCardSchema)

export default TarotCard

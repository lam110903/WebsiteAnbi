import mongoose, { Document, Schema } from 'mongoose'

export interface IBoxAward extends Document {
    code: string
    name: string
    description: string
    bonusBalance: number
    openRate: number
    winCountAdjustment: number
    imageUrl: string
    cloudinaryPublicId: string
    createdAt?: Date
    updatedAt?: Date
}

const BoxAwardSchema = new Schema<IBoxAward>(
    {
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        name: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        bonusBalance: { type: Number, required: true, default: 0, min: 0 },
        openRate: { type: Number, required: true, enum: [0, 5, 10], default: 5 },
        winCountAdjustment: { type: Number, required: true, default: 0 },
        imageUrl: { type: String, required: true },
        cloudinaryPublicId: { type: String, required: true },
    },
    { timestamps: true }
)

const BoxAward = mongoose.models.BoxAward || mongoose.model<IBoxAward>('BoxAward', BoxAwardSchema)

export default BoxAward

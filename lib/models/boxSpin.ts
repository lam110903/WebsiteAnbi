import mongoose, { Document, Schema } from 'mongoose'

type BoxSpinAwardSnapshot = {
    code: string
    name: string
    description: string
    imageUrl: string
    bonusBalance?: number
    openRate?: number
}

export interface IBoxSpin extends Document {
    userUid: string
    result: 'win' | 'miss'
    award: BoxSpinAwardSnapshot
    displayedAward?: BoxSpinAwardSnapshot | null
    bonusCredited: number
    createdAt?: Date
}

const AwardSnapshotSchema = new Schema<BoxSpinAwardSnapshot>(
    {
        code: { type: String, required: true },
        name: { type: String, required: true },
        description: { type: String, required: true },
        imageUrl: { type: String, required: true },
        bonusBalance: { type: Number },
        openRate: { type: Number },
    },
    { _id: false }
)

const BoxSpinSchema = new Schema<IBoxSpin>(
    {
        userUid: { type: String, required: true, index: true },
        result: { type: String, enum: ['win', 'miss'], required: true },
        award: { type: AwardSnapshotSchema, required: true },
        displayedAward: { type: AwardSnapshotSchema, default: null },
        bonusCredited: { type: Number, default: 0, min: 0 },
    },
    { timestamps: true }
)

BoxSpinSchema.index({ userUid: 1, createdAt: -1 })

export default mongoose.models.BoxSpin || mongoose.model<IBoxSpin>('BoxSpin', BoxSpinSchema)
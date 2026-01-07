import mongoose from 'mongoose';

const spinHistorySchema = new mongoose.Schema({
    uid: {
        type: String,
        required: true,
        index: true
    },
    userEmail: {
        type: String,
        required: true
    },
    userName: {
        type: String,
        default: ''
    },
    prizeId: {
        type: Number,
        required: true
    },
    prizeName: {
        type: String,
        required: true
    },
    prizeCode: {
        type: String,
        default: ''
    },
    bonusReceived: {
        type: Number,
        default: 0
    },
    spinTime: {
        type: Date,
        default: Date.now,
        index: true
    },
    userBalanceAfterSpin: {
        type: Number,
        default: 0
    },
    userTotalRecharged: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Create indexes for efficient querying
spinHistorySchema.index({ spinTime: -1 });
spinHistorySchema.index({ uid: 1, spinTime: -1 });

export default mongoose.models.SpinHistory || mongoose.model('SpinHistory', spinHistorySchema);

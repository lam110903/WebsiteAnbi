import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({
    title: { type: String, default: 'Video từ YouTube' },
    youtubeLink: { type: String, required: true },
    channelName: { type: String, default: '' },
    channelUrl: { type: String, default: '' },
    productIds: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

export const Video = mongoose.models.Video || mongoose.model('Video', videoSchema);

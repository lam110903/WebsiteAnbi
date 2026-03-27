import mongoose, { Schema, Document } from 'mongoose';

interface IApplication extends Document {
    jobId: string;
    userId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    coverLetter: string;
    cvFile: string | null; // Base64 encoded CV
    cvFileName: string | null;
    status: 'pending' | 'reviewed' | 'accepted' | 'rejected'; // Application status
    createdAt: Date;
    updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
    {
        jobId: {
            type: String,
            required: [true, 'Job ID is required'],
            index: true,
        },
        userId: {
            type: String,
            required: [true, 'User ID is required'],
            index: true,
        },
        fullName: {
            type: String,
            required: [true, 'Full name is required'],
            minlength: [2, 'Full name must be at least 2 characters'],
            maxlength: [100, 'Full name must not exceed 100 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
        },
        phoneNumber: {
            type: String,
            required: [true, 'Phone number is required'],
            minlength: [10, 'Phone number must be at least 10 digits'],
        },
        coverLetter: {
            type: String,
            required: [true, 'Cover letter is required'],
            minlength: [10, 'Cover letter must be at least 10 characters'],
            maxlength: [2000, 'Cover letter must not exceed 2000 characters'],
        },
        cvFile: {
            type: String,
            default: null, // Base64 encoded file
        },
        cvFileName: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: ['pending', 'reviewed', 'accepted', 'rejected'],
            default: 'pending',
            index: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
            index: true,
        },
        updatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// Composite index for job-user combination
ApplicationSchema.index({ jobId: 1, userId: 1 }, { unique: true });

// Indexes for admin queries
ApplicationSchema.index({ jobId: 1, status: 1 });
ApplicationSchema.index({ userId: 1, createdAt: -1 });

const Application = mongoose.models.Application || mongoose.model<IApplication>('Application', ApplicationSchema);

export default Application;

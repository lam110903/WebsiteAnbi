import mongoose, { Document, Schema } from 'mongoose';

export interface IJob extends Document {
    userId: string; // ID của người đăng tin
    companyName: string;
    companyLogo: string; // URL sau khi upload
    jobTitle: string;
    description: string;
    jobType: 'full-time' | 'part-time' | 'internship' | 'other';
    jobCategory: 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    hiringQuantity: number; // Số lượng tuyển
    qualification: string; // Bằng cấp
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number; // Số ngày hiển thị
    expiryDate: Date; // Ngày hết hạn
    agreeTerms: boolean;
    urgent?: boolean;
    views: number; // Số lượt xem
    applications: number; // Số lượt ứng tuyển
    createdAt: Date;
    updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
    {
        userId: {
            type: String,
            required: [true, 'User ID là bắt buộc'],
        },
        companyName: {
            type: String,
            required: [true, 'Tên công ty là bắt buộc'],
            trim: true,
        },
        companyLogo: {
            type: String,
            default: '',
        },
        jobTitle: {
            type: String,
            required: [true, 'Tên công việc là bắt buộc'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Mô tả công việc là bắt buộc'],
        },
        jobType: {
            type: String,
            enum: ['full-time', 'part-time', 'internship', 'other'],
            required: [true, 'Hình thức làm việc là bắt buộc'],
        },
        jobCategory: {
            type: String,
            enum: ['seo', 'ads', 'development', 'design', 'marketing', 'sales', 'accounting', 'hr', 'support', 'content', 'video', 'ecommerce', 'business', 'other'],
            required: [true, 'Ngành nghề là bắt buộc'],
        },
        location: {
            type: String,
            required: [true, 'Địa điểm là bắt buộc'],
            trim: true,
        },
        salaryFrom: {
            type: String,
            default: '',
        },
        salaryTo: {
            type: String,
            default: '',
        },
        salaryType: {
            type: String,
            enum: ['range', 'agreement'],
            required: [true, 'Loại lương là bắt buộc'],
        },
        requirements: {
            type: [String],
            required: [true, 'Yêu cầu công việc là bắt buộc'],
            validate: {
                validator: function(v: string[]) {
                    return v && v.filter((r) => r.trim()).length > 0;
                },
                message: 'Phải có ít nhất một yêu cầu',
            },
        },
        benefits: {
            type: String,
            default: '',
        },
        workingTime: {
            type: String,
            required: [true, 'Thời gian làm việc là bắt buộc'],
        },
        displayDuration: {
            type: Number,
            required: [true, 'Thời gian hiển thị là bắt buộc'],
            min: [1, 'Thời gian phải tối thiểu 1 ngày'],
            max: [365, 'Thời gian phải tối đa 365 ngày'],
        },
        expiryDate: {
            type: Date,
            required: [true, 'Ngày hết hạn là bắt buộc'],
        },
        agreeTerms: {
            type: Boolean,
            required: [true, 'Phải đồng ý với các điều khoản'],
            validate: {
                validator: function(v: boolean) {
                    return v === true;
                },
                message: 'Phải đồng ý với các điều khoản',
            },
        },
        hiringQuantity: {
            type: Number,
            required: [true, 'Số lượng tuyển là bắt buộc'],
            min: [1, 'Số lượng phải tối thiểu 1'],
        },
        qualification: {
            type: String,
            required: [true, 'Bằng cấp là bắt buộc'],
            trim: true,
        },
        urgent: {
            type: Boolean,
            default: false,
        },
        views: {
            type: Number,
            default: 0,
        },
        applications: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Index cho query nhanh
JobSchema.index({ location: 1, jobCategory: 1 });
JobSchema.index({ expiryDate: 1 }); // Để xóa bài hết hạn
JobSchema.index({ createdAt: -1 }); // Để sort theo ngày đăng

export default mongoose.models.Job || mongoose.model<IJob>('Job', JobSchema);

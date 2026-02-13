import mongoose, { Schema, Document, Model } from 'mongoose';

// Interface for ServicePackageRegistration
export interface IServicePackageRegistration extends Document {
    fullName: string;
    email: string;
    phone: string;
    company: string;
    website: string;
    message: string;
    packageName: string;
    packagePrice: string;
    status: 'pending' | 'completed' | 'cancelled';
    createdAt: Date;
    updatedAt: Date;
}

// Schema for ServicePackageRegistration
const ServicePackageRegistrationSchema = new Schema<IServicePackageRegistration>(
    {
        fullName: {
            type: String,
            required: [true, 'Vui lòng nhập họ tên'],
            trim: true,
            minlength: [2, 'Họ tên phải có ít nhất 2 ký tự'],
        },
        email: {
            type: String,
            required: [true, 'Vui lòng nhập email'],
            trim: true,
            lowercase: true,
            validate: {
                validator: function (v: string) {
                    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
                },
                message: 'Email không đúng định dạng',
            },
        },
        phone: {
            type: String,
            required: [true, 'Vui lòng nhập số điện thoại'],
            trim: true,
            validate: {
                validator: function (v: string) {
                    return /^0\d{9}$/.test(v);
                },
                message: 'Số điện thoại phải bắt đầu từ 0 và có đủ 10 số',
            },
        },
        company: {
            type: String,
            trim: true,
            default: '',
        },
        website: {
            type: String,
            trim: true,
            default: '',
            validate: {
                validator: function (v: string) {
                    if (!v || v.trim() === '') return true; // Optional field
                    try {
                        new URL(v);
                        return true;
                    } catch {
                        return false;
                    }
                },
                message: 'URL website không đúng định dạng',
            },
        },
        message: {
            type: String,
            trim: true,
            default: '',
        },
        packageName: {
            type: String,
            required: [true, 'Vui lòng chọn gói dịch vụ'],
            trim: true,
        },
        packagePrice: {
            type: String,
            required: [true, 'Vui lòng chọn gía gói dịch vụ'],
            trim: true,
        },
        status: {
            type: String,
            enum: ['pending', 'completed', 'cancelled'],
            default: 'pending',
        },
    },
    {
        timestamps: true,
    }
);

// Create or retrieve the model
const ServicePackageRegistration: Model<IServicePackageRegistration> =
    mongoose.models.ServicePackageRegistration ||
    mongoose.model<IServicePackageRegistration>(
        'ServicePackageRegistration',
        ServicePackageRegistrationSchema
    );

export default ServicePackageRegistration;

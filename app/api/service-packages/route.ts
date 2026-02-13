import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ServicePackageRegistration from '@/lib/models/servicePackageRegistration';
import { sendServicePackageConfirmationEmail } from '@/lib/emailService';
import { sendServicePackageTelegramMessage } from '@/lib/telegram';

export async function GET(request: NextRequest) {
    try {
        await connectDB();

        // Fetch all service package registrations
        const registrations = await ServicePackageRegistration.find()
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(
            {
                success: true,
                data: registrations,
                total: registrations.length
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Service package fetch error:', error);
        return NextResponse.json(
            { error: 'Lỗi khi lấy dữ liệu. Vui lòng thử lại sau.' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectDB();
        
        const { fullName, email, phone, company, website, message, packageName, packagePrice } = await request.json();

        // Validate required fields
        if (!fullName || !email || !phone || !packageName) {
            return NextResponse.json(
                { error: 'Vui lòng điền đầy đủ thông tin bắt buộc' },
                { status: 400 }
            );
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Email không đúng định dạng' },
                { status: 400 }
            );
        }

        // Validate phone number
        const phoneRegex = /^0\d{9}$/;
        if (!phoneRegex.test(phone)) {
            return NextResponse.json(
                { error: 'Số điện thoại không đúng định dạng' },
                { status: 400 }
            );
        }

        // Validate website URL if provided
        if (website && website.trim()) {
            try {
                new URL(website);
            } catch {
                return NextResponse.json(
                    { error: 'URL website không đúng định dạng' },
                    { status: 400 }
                );
            }
        }

        // Create new registration record
        const registration = await ServicePackageRegistration.create({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            company: company?.trim() || '',
            website: website?.trim() || '',
            message: message?.trim() || '',
            packageName: packageName.trim(),
            packagePrice: packagePrice.trim()
        });

        // Send confirmation email to customer (async, don't wait)
        sendServicePackageConfirmationEmail({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            company: company?.trim(),
            website: website?.trim(),
            message: message?.trim(),
            packageName: packageName.trim(),
            packagePrice: packagePrice.trim()
        }).catch(err => {
            console.error('Failed to send confirmation email:', err);
            // Email failure doesn't affect registration success
        });

        // Send Telegram notification (async, don't wait)
        sendServicePackageTelegramMessage({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            packageName: packageName.trim(),
            packagePrice: packagePrice.trim(),
            company: company?.trim(),
            website: website?.trim(),
            message: message?.trim()
        }).catch(err => {
            console.error('Failed to send Telegram notification:', err);
            // Telegram failure doesn't affect registration success
        });

        return NextResponse.json(
            {
                success: true,
                message: 'Đăng ký gói dịch vụ thành công!',
                id: registration._id
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Service package registration error:', error);
        return NextResponse.json(
            { error: 'Lỗi máy chủ. Vui lòng thử lại sau.' },
            { status: 500 }
        );
    }
}

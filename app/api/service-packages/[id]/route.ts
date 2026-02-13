import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ServicePackageRegistration from '@/lib/models/servicePackageRegistration';
import { Types } from 'mongoose';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const registration = await ServicePackageRegistration.findById(id);

        if (!registration) {
            return NextResponse.json(
                { error: 'Không tìm thấy đơn đăng ký' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: registration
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

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const registration = await ServicePackageRegistration.findByIdAndDelete(id);

        if (!registration) {
            return NextResponse.json(
                { error: 'Không tìm thấy đơn đăng ký' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: 'Đã xóa đơn đăng ký thành công',
                id: id
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Service package delete error:', error);
        return NextResponse.json(
            { error: 'Lỗi khi xóa dữ liệu. Vui lòng thử lại sau.' },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const body = await request.json();
        const { fullName, email, phone, company, website, message, packageName, packagePrice, status } = body;

        // Validate email format if provided
        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return NextResponse.json(
                    { error: 'Email không đúng định dạng' },
                    { status: 400 }
                );
            }
        }

        // Validate phone number if provided
        if (phone) {
            const phoneRegex = /^0\d{9}$/;
            if (!phoneRegex.test(phone)) {
                return NextResponse.json(
                    { error: 'Số điện thoại không đúng định dạng' },
                    { status: 400 }
                );
            }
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

        const updateData: Record<string, string> = {};
        if (fullName) updateData.fullName = fullName.trim();
        if (email) updateData.email = email.trim().toLowerCase();
        if (phone) updateData.phone = phone.trim();
        if (company !== undefined) updateData.company = company?.trim() || '';
        if (website !== undefined) updateData.website = website?.trim() || '';
        if (message !== undefined) updateData.message = message?.trim() || '';
        if (packageName) updateData.packageName = packageName.trim();
        if (packagePrice) updateData.packagePrice = packagePrice.trim();
        if (status) updateData.status = status;

        const registration = await ServicePackageRegistration.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!registration) {
            return NextResponse.json(
                { error: 'Không tìm thấy đơn đăng ký' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: 'Cập nhật thành công',
                data: registration
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Service package update error:', error);
        return NextResponse.json(
            { error: 'Lỗi khi cập nhật dữ liệu. Vui lòng thử lại sau.' },
            { status: 500 }
        );
    }
}

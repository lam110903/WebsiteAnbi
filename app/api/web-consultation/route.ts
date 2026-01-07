import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ContactWeb from '@/lib/models/contactWeb';
import { sendWebConsultationEmail } from '@/lib/emailService';

export async function POST(request: NextRequest) {
    try {
        await dbConnect();
        
        const body = await request.json();
        const { name, phone, email, productName, productPrice } = body;

        // Kiểm tra các trường bắt buộc
        if (!name || !phone) {
            return NextResponse.json(
                { success: false, message: 'Vui lòng điền đầy đủ thông tin bắt buộc (Họ tên và Số điện thoại)' },
                { status: 400 }
            );
        }

        // Tạo đơn đăng ký tư vấn website
        const contactData = {
            name: name.trim(),
            phone: phone.trim(),
            email: email?.trim() || '',
            subject: 'thiet-ke-website', // Mặc định là thiết kế website
            servicePackage: 'goi-tuy-chinh', // Dùng gói tùy chỉnh cho tất cả đơn từ form
            industry: 'khac', // Mặc định
            message: productPrice 
                ? `Đăng ký tư vấn cho: ${productName}. Giá: ${productPrice.toLocaleString('vi-VN')}₫`
                : productName 
                    ? `Đăng ký tư vấn cho: ${productName}`
                    : 'Đăng ký tư vấn thiết kế website',
            status: 'new',
        };

        const newContact = await ContactWeb.create(contactData);

        // Gửi email thông báo cho admin (không đợi kết quả để không làm chậm response)
        sendWebConsultationEmail({
            customerName: newContact.name,
            customerPhone: newContact.phone,
            customerEmail: newContact.email || '',
            packageName: productName,
            packagePrice: productPrice,
            createdAt: newContact.createdAt.toISOString(),
        }).catch(err => {
            console.error('Failed to send email notification:', err);
            // Không throw error để không ảnh hưởng đến response
        });

        return NextResponse.json(
            { 
                success: true, 
                message: 'Đăng ký tư vấn thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất.',
                data: newContact 
            },
            { status: 201 }
        );

    } catch (error: unknown) {
        console.error('Error creating web consultation:', error);
        
        // Xử lý lỗi validation của Mongoose
        if (error instanceof Error && error.name === 'ValidationError') {
            const mongooseError = error as unknown as { errors: Record<string, { message: string }> };
            const messages = Object.values(mongooseError.errors).map((err) => err.message);
            return NextResponse.json(
                { success: false, message: messages.join(', ') },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { success: false, message: 'Có lỗi xảy ra khi gửi đăng ký. Vui lòng thử lại sau.' },
            { status: 500 }
        );
    }
}

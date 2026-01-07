import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ContactWeb from '@/lib/models/contactWeb';

export async function GET(request: NextRequest) {
    try {
        await dbConnect();

        // Lấy tất cả các đơn đăng ký tư vấn website
        const contacts = await ContactWeb.find({ subject: 'thiet-ke-website' })
            .sort({ createdAt: -1 })
            .lean();

        // Format dữ liệu theo interface WebsiteOrder
        const orders = contacts.map((contact, index) => ({
            _id: contact._id.toString(),
            orderId: `WEB${String(index + 1).padStart(4, '0')}`,
            customerName: contact.name,
            customerEmail: contact.email || '',
            customerPhone: contact.phone,
            packageName: contact.message || contact.servicePackage,
            packagePrice: 0, // Có thể parse từ message nếu cần
            status: mapStatus(contact.status),
            createdAt: contact.createdAt,
            notes: contact.message,
        }));

        return NextResponse.json(
            { success: true, orders },
            { status: 200 }
        );

    } catch (error: unknown) {
        console.error('Error fetching website orders:', error);
        return NextResponse.json(
            { success: false, message: 'Có lỗi xảy ra khi lấy danh sách đơn hàng.' },
            { status: 500 }
        );
    }
}

// Map status từ ContactWeb sang WebsiteOrder
function mapStatus(status: string): 'consulted' | 'closed' | 'in-progress' | 'delivered' {
    switch (status) {
        case 'new':
            return 'consulted';
        case 'processing':
            return 'in-progress';
        case 'completed':
            return 'delivered';
        case 'cancelled':
            return 'closed';
        default:
            return 'consulted';
    }
}

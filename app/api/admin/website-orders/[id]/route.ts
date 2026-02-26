import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ContactWeb from '@/lib/models/contactWeb';
import mongoose from 'mongoose';

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();

        const { id } = await params;
        const idStr = String(id ?? '').trim();
        if (!mongoose.Types.ObjectId.isValid(idStr)) {
            return NextResponse.json(
                { success: false, message: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const deletedContact = await ContactWeb.findByIdAndDelete(idStr);

        if (!deletedContact) {
            return NextResponse.json(
                { success: false, message: 'Không tìm thấy đơn hàng' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { success: true, message: 'Xóa đơn hàng thành công' },
            { status: 200 }
        );

    } catch (error: unknown) {
        console.error('Error deleting website order:', error);
        return NextResponse.json(
            { success: false, message: 'Có lỗi xảy ra khi xóa đơn hàng.' },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();
        const { id } = await params;
        const idStr = String(id ?? '').trim();
        const body = await request.json();
        const { status } = body;
        if (!mongoose.Types.ObjectId.isValid(idStr)) {
            return NextResponse.json(
                { success: false, message: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        // Map status từ WebsiteOrder về ContactWeb
        const contactStatus = mapStatusToContact(status);

        const updatedContact = await ContactWeb.findByIdAndUpdate(
            idStr,
            { status: contactStatus },
            { new: true, runValidators: true }
        );

        if (!updatedContact) {
            return NextResponse.json(
                { success: false, message: 'Không tìm thấy đơn hàng' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { success: true, message: 'Cập nhật trạng thái thành công', data: updatedContact },
            { status: 200 }
        );

    } catch (error: unknown) {
        console.error('Error updating website order:', error);
        return NextResponse.json(
            { success: false, message: 'Có lỗi xảy ra khi cập nhật trạng thái.' },
            { status: 500 }
        );
    }
}

// Map status từ WebsiteOrder về ContactWeb
function mapStatusToContact(status: string): 'new' | 'processing' | 'completed' | 'cancelled' {
    switch (status) {
        case 'consulted':
            return 'new';
        case 'in-progress':
            return 'processing';
        case 'delivered':
            return 'completed';
        case 'closed':
            return 'cancelled';
        default:
            return 'new';
    }
}

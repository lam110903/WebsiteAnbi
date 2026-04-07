import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Notification from '@/lib/models/notification';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { title, content, link, sendToAll, recipientIds } = await request.json();

    // Validation
    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: 'Tiêu đề là bắt buộc' },
        { status: 400 }
      );
    }

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Nội dung là bắt buộc' },
        { status: 400 }
      );
    }

    if (title.length > 100) {
      return NextResponse.json(
        { error: 'Tiêu đề không được vượt quá 100 ký tự' },
        { status: 400 }
      );
    }

    if (content.length > 1000) {
      return NextResponse.json(
        { error: 'Nội dung không được vượt quá 1000 ký tự' },
        { status: 400 }
      );
    }

    // Validate link if provided
    if (link && link.trim()) {
      try {
        new URL(link);
      } catch {
        return NextResponse.json(
          { error: 'Link không hợp lệ' },
          { status: 400 }
        );
      }
    }

    // Validate recipients
    let finalRecipientIds: string[] | 'all' = 'all';
    if (sendToAll === false || sendToAll === 'false') {
      if (!Array.isArray(recipientIds) || recipientIds.length === 0) {
        return NextResponse.json(
          { error: 'Vui lòng chọn ít nhất một tài khoản nhận thông báo' },
          { status: 400 }
        );
      }
      finalRecipientIds = recipientIds;
    }

    // Create notification
    const notification = new Notification({
      title: title.trim(),
      content: content.trim(),
      link: link && link.trim() ? link.trim() : null,
      isRead: false,
      recipientIds: finalRecipientIds,
    });

    await notification.save();
    console.log('[API] Created notification with recipients:', notification);

    return NextResponse.json(
      {
        success: true,
        message: 'Thông báo đã được tạo thành công',
        data: notification,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tạo thông báo' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();

    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    console.log('[API] Fetched notifications:', notifications.length, 'notifications');
    if (notifications.length > 0) {
      console.log('[API] First notification isRead:', notifications[0].isRead);
    }

    return NextResponse.json(
      {
        success: true,
        data: notifications,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Lỗi khi lấy danh sách thông báo' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID thông báo là bắt buộc' },
        { status: 400 }
      );
    }

    const result = await Notification.findByIdAndDelete(id);

    if (!result) {
      return NextResponse.json(
        { error: 'Không tìm thấy thông báo' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Thông báo đã được xóa' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json(
      { error: 'Lỗi khi xóa thông báo' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    console.log('[API] Updating notification:', id);

    if (!id) {
      return NextResponse.json(
        { error: 'ID thông báo là bắt buộc' },
        { status: 400 }
      );
    }

    const notification = await Notification.findByIdAndUpdate(
      id,
      { isRead: true },
      { new: true }
    );

    console.log('[API] Updated notification:', notification);

    if (!notification) {
      return NextResponse.json(
        { error: 'Không tìm thấy thông báo' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Thông báo đã được đánh dấu là đã đọc',
        data: notification,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json(
      { error: 'Lỗi khi cập nhật thông báo' },
      { status: 500 }
    );
  }
}

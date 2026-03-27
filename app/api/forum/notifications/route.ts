import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface DecodedToken {
  uid: string;
}

interface MarkReadBody {
  id?: string;
  markAllAsRead?: boolean;
}

const verifyUser = async (req: NextRequest): Promise<DecodedToken | null> => {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }

  const idToken = authHeader.substring(7);
  const admin = getAdmin();
  const auth = getAuth(admin);

  try {
    return (await auth.verifyIdToken(idToken)) as DecodedToken;
  } catch {
    return null;
  }
};

export async function GET(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const admin = getAdmin();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 100);

    const db = getFirestore(admin);
    const snapshot = await db
      .collection('forumNotifications')
      .where('recipientUid', '==', decodedToken.uid)
      .get();

    const notifications = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        type: data.type || 'post_like',
        actorUid: data.actorUid || '',
        actorName: data.actorName || 'Một người dùng',
        actorAvatar: data.actorAvatar || null,
        postId: data.postId || '',
        commentId: data.commentId || '',
        postTitle: data.postTitle || 'bài viết của bạn',
        jobId: data.jobId || '',
        jobTitle: data.jobTitle || 'công việc',
        message: data.message || '',
        isRead: Boolean(data.isRead),
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      };
    })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);

    return NextResponse.json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error('[API/FORUM/NOTIFICATIONS] GET Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as MarkReadBody;

    const admin = getAdmin();
    const db = getFirestore(admin);

    // Batch mark all as read
    if (body.markAllAsRead) {
      const snapshot = await db
        .collection('forumNotifications')
        .where('recipientUid', '==', decodedToken.uid)
        .where('isRead', '==', false)
        .get();

      const batch = db.batch();
      const updateTime = new Date();
      const updatedCount = snapshot.docs.length;

      snapshot.docs.forEach((doc) => {
        batch.update(doc.ref, {
          isRead: true,
          readAt: updateTime,
        });
      });

      await batch.commit();

      return NextResponse.json({
        success: true,
        data: {
          markedCount: updatedCount,
        },
      });
    }

    // Mark single notification as read
    if (!body?.id) {
      return NextResponse.json(
        { error: 'Notification ID or markAllAsRead flag is required' },
        { status: 400 }
      );
    }

    const notificationRef = db.collection('forumNotifications').doc(body.id);
    const notificationDoc = await notificationRef.get();

    if (!notificationDoc.exists) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      );
    }

    const notificationData = notificationDoc.data();
    if (notificationData?.recipientUid !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'You do not have permission to update this notification' },
        { status: 403 }
      );
    }

    await notificationRef.update({
      isRead: true,
      readAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      data: {
        id: body.id,
        isRead: true,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/NOTIFICATIONS] PATCH Error:', error);
    return NextResponse.json(
      { error: 'Failed to mark notification as read', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import { getAuthUser } from '@/lib/firebaseAdmin';
import AutoLink from '@/lib/models/autoLink';

type SaveAutoLinkBody = {
  affiliateLink: string;
  planType: 'starter' | 'pro' | 'max';
  platforms?: string[];
  amount?: number;
  service?: string;
};

export async function POST(req: NextRequest) {
  try {
    const r = req;
    const body = (await req.json()) as SaveAutoLinkBody;

    console.log('Save AutoLink request body:', body);

    // Verify token
    const authUser = await getAuthUser(r);
    if (!authUser) {
      console.warn('Unauthorized saveAutoLink attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Authenticated UID:', authUser.uid);

    await connectDB();

    const { affiliateLink, planType, platforms = [], amount = 0, service = 'auto-link' } = body;

    if (!affiliateLink || !planType) {
      console.warn('Missing affiliateLink or planType', { affiliateLink, planType });
      return NextResponse.json({ error: 'Missing affiliateLink or planType' }, { status: 400 });
    }

    const doc = await AutoLink.create({
      userId: authUser.uid,
      affiliateLink,
      planType,
      platforms,
      amount,
      service,
      status: 'Đang tiến hành',
    });

    console.log('AutoLink created:', doc._id);

    return NextResponse.json({ success: true, data: doc });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Không thể lưu link';
    const stack = err instanceof Error ? err.stack : undefined;
    console.error('Failed to save auto-link:', message, stack ?? 'no-stack');
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

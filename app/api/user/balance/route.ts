import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import User from '@/lib/models/webUser';
import { getAdmin } from '@/lib/firebaseAdmin';

export async function GET(request: NextRequest) {
    try {
        // Get auth token from request
        const authHeader = request.headers.get('authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const token = authHeader.substring(7);
        
        // Verify token with Firebase Admin
        const adminApp = getAdmin();
        const decodedToken = await adminApp.auth().verifyIdToken(token);
        const uid = decodedToken.uid;

        // Connect to MongoDB
        await dbConnect();

        // Get user balance from MongoDB
        const user = await User.findOne({ uid });

        if (!user) {
            return NextResponse.json({ balance: 0 });
        }

        const balance = user.balance || 0;

        return NextResponse.json({ balance });
    } catch (error) {
        console.error('Error fetching balance:', error);
        return NextResponse.json(
            { error: 'Failed to fetch balance' },
            { status: 500 }
        );
    }
}

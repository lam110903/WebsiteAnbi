import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import User from '@/lib/models/webUser';
import { getAdmin } from '@/lib/firebaseAdmin';
import mongoose from 'mongoose';

export async function POST(request: NextRequest) {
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

        // Parse request body
        const body = await request.json();
        const { amount, planType, service } = body;

        if (!amount || amount <= 0) {
            return NextResponse.json(
                { error: 'Invalid amount' },
                { status: 400 }
            );
        }

        // Get user data and check balance
        const user = await User.findOne({ uid });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        const currentBalance = user.balance || 0;

        if (currentBalance < amount) {
            return NextResponse.json(
                { error: 'Insufficient balance' },
                { status: 400 }
            );
        }

        // Deduct balance
        const newBalance = currentBalance - amount;
        const timestamp = new Date();

        await User.updateOne(
            { uid },
            {
                balance: newBalance,
                updatedAt: timestamp,
            }
        );

        // Create transaction record in a separate collection
        const db = mongoose.connection.db;
        if (db) {
            await db.collection('transactions').insertOne({
                userId: uid,
                type: 'debit',
                amount,
                planType,
                service,
                previousBalance: currentBalance,
                newBalance,
                description: `Auto-link service - ${planType} plan`,
                timestamp,
                createdAt: new Date(),
            });
        }

        return NextResponse.json({
            success: true,
            newBalance,
            amountDeducted: amount,
            message: `Successfully deducted ${amount.toLocaleString('vi-VN')}đ`,
        });
    } catch (error) {
        console.error('Error deducting balance:', error);
        return NextResponse.json(
            { error: 'Failed to deduct balance' },
            { status: 500 }
        );
    }
}

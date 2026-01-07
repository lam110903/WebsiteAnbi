import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import SpinHistory from '../../../lib/models/spinHistory';
import WebUser from '../../../lib/models/webUser';
import { getAdmin } from '../../../lib/firebaseAdmin';

// Hàm mã hóa tên người dùng
function maskUserName(name: string): string {
    if (!name || name.length <= 3) return name;
    
    // Nếu là email, chỉ lấy phần trước @
    const emailMatch = name.match(/^([^@]+)@/);
    if (emailMatch) {
        name = emailMatch[1];
    }
    
    // Hiển thị 3-5 ký tự đầu, còn lại thay bằng *
    const visibleChars = Math.min(5, Math.ceil(name.length * 0.4));
    const maskedPart = '*'.repeat(Math.min(5, name.length - visibleChars));
    
    return name.substring(0, visibleChars) + maskedPart;
}

interface SpinRecord {
    id: string;
    userEmail: string;
    userName: string;
    prizeName: string;
    prizeCode: string;
    spinTime: Date;
    currentBalance: number;
    totalRecharged: number;
    currentSpins: number;
    totalSpins: number;
    bonusReceived: number;
}

type Data = {
    success: boolean;
    records?: SpinRecord[];
    history?: Array<{
        _id: string;
        prizeName: string;
        prizeCode?: string;
        bonusReceived: number;
        spinDate: string;
        userName?: string;
    }>;
    message?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
    try {
        await dbConnect();

        if (req.method === 'GET') {
            const { userOnly, limit } = req.query;
            let uid: string | undefined;

            // Nếu userOnly=true, verify token và lấy uid
            if (userOnly === 'true') {
                const token = req.headers.authorization?.replace('Bearer ', '');
                if (!token) {
                    return res.status(401).json({ 
                        success: false, 
                        message: 'Unauthorized' 
                    });
                }

                try {
                    const admin = getAdmin();
                    const decodedToken = await admin.auth().verifyIdToken(token);
                    uid = decodedToken.uid;
                } catch (error) {
                    console.error('Token verification error:', error);
                    return res.status(401).json({ 
                        success: false, 
                        message: 'Invalid token' 
                    });
                }
            }

            // Build query
            const query = uid ? { uid } : {};
            const limitValue = limit ? parseInt(limit as string) : 1000;

            // Get spin history
            const spinRecords = await SpinHistory.find(query)
                .sort({ spinTime: -1 })
                .limit(limitValue)
                .lean();

            // Get unique user UIDs
            const userUids = [...new Set(spinRecords.map(r => r.uid))];

            // Fetch current user data for each UID
            const users = await WebUser.find({ uid: { $in: userUids } }).lean();
            const userMap = new Map(users.map(u => [u.uid, u]));

            // Format response dựa vào userOnly
            if (userOnly === 'true') {
                // Response format cho user history (component list of winners)
                const history = spinRecords.map(record => ({
                    _id: record._id.toString(),
                    prizeName: record.prizeName,
                    prizeCode: record.prizeCode || '',
                    bonusReceived: record.bonusReceived || 0,
                    spinDate: record.spinTime.toISOString()
                }));

                return res.status(200).json({ 
                    success: true, 
                    history 
                });
            } else {
                // Response format cho admin hoặc danh sách winners
                // Combine spin history with current user data
                const enrichedRecords = spinRecords.map(record => {
                    const currentUser = userMap.get(record.uid);
                    
                    // Count total spins for this user
                    const userSpins = spinRecords.filter(r => r.uid === record.uid);
                    const totalSpins = userSpins.length;

                    return {
                        id: record._id.toString(),
                        userEmail: record.userEmail,
                        userName: record.userName || currentUser?.email || 'Unknown',
                        prizeName: record.prizeName,
                        prizeCode: record.prizeCode || '',
                        spinTime: record.spinTime,
                        currentBalance: currentUser?.balance || 0,
                        totalRecharged: currentUser?.totalRecharged || record.userTotalRecharged || 0,
                        currentSpins: Math.floor((currentUser?.balance || 0) / 50000),
                        totalSpins: totalSpins,
                        bonusReceived: record.bonusReceived || 0
                    };
                });

                // Trả về dạng history cho component list of winners (mã hóa tên)
                const history = enrichedRecords.map(record => ({
                    _id: record.id,
                    userName: maskUserName(record.userName),
                    prizeName: record.prizeName,
                    prizeCode: record.prizeCode,
                    bonusReceived: record.bonusReceived,
                    spinDate: record.spinTime.toISOString()
                }));

                return res.status(200).json({ 
                    success: true, 
                    records: enrichedRecords,
                    history
                });
            }

        } else if (req.method === 'POST') {
            // Create new spin record
            const { 
                uid, 
                userEmail, 
                userName,
                prizeId,
                prizeName, 
                prizeCode,
                bonusReceived,
                userBalanceAfterSpin,
                userTotalRecharged
            } = req.body;

            if (!uid || !userEmail || !prizeName) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Missing required fields' 
                });
            }

            await SpinHistory.create({
                uid,
                userEmail,
                userName: userName || userEmail,
                prizeId,
                prizeName,
                prizeCode: prizeCode || '',
                bonusReceived: bonusReceived || 0,
                spinTime: new Date(),
                userBalanceAfterSpin: userBalanceAfterSpin || 0,
                userTotalRecharged: userTotalRecharged || 0
            });

            return res.status(201).json({ 
                success: true, 
                message: 'Spin record created successfully' 
            });

        } else if (req.method === 'DELETE') {
            // Delete spin record
            const { id } = req.query;

            if (!id || typeof id !== 'string') {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Missing record ID' 
                });
            }

            await SpinHistory.findByIdAndDelete(id);

            return res.status(200).json({ 
                success: true, 
                message: 'Record deleted successfully' 
            });

        } else {
            return res.status(405).json({ 
                success: false, 
                message: 'Method not allowed' 
            });
        }

    } catch (error) {
        console.error('Error in spin history API:', error);
        return res.status(500).json({ 
            success: false, 
            message: error instanceof Error ? error.message : 'Internal server error' 
        });
    }
}

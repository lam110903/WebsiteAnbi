import { NextApiRequest, NextApiResponse } from 'next';

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '10mb',
        },
    },
};
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';

interface PrizeProduct {
    id: number;
    name: string;
    image: string;
    probability: number;
    rank: 'none' | 'first' | 'second' | 'third';
    price: number;
    code?: string;
    bonusBalance?: number;
}

interface LuckyWheelConfig {
    products: PrizeProduct[];
    updatedAt: Date;
}

// Define schema and model
const luckyWheelSchema = new mongoose.Schema({
    products: [{
        id: Number,
        name: String,
        image: String,
        probability: Number,
        rank: String,
        price: { type: Number, default: 0 },
        code: { type: String, default: '' },
        bonusBalance: { type: Number, default: 0 }
    }],
    updatedAt: Date
}, { strict: false });

// Xóa model cũ nếu tồn tại và tạo lại
if (mongoose.models.lucky_wheel_config) {
    delete mongoose.models.lucky_wheel_config;
}

const LuckyWheelModel = mongoose.model('lucky_wheel_config', luckyWheelSchema);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        await connectDB();

        if (req.method === 'GET') {
            // Lấy cấu hình hiện tại
            const config = await LuckyWheelModel.findOne({});
            
            if (!config) {
                return res.status(200).json({ products: [] });
            }

            return res.status(200).json({ products: config.products });
        } 
        
        else if (req.method === 'POST') {
            // Lưu cấu hình mới
            const { products } = req.body;

            console.log('Received products to save:', JSON.stringify(products, null, 2));

            if (!Array.isArray(products)) {
                return res.status(400).json({ error: 'Invalid products data' });
            }

            // Xóa cấu hình cũ và thêm mới
            await LuckyWheelModel.deleteMany({});
            const saved = await LuckyWheelModel.create({
                products,
                updatedAt: new Date()
            });

            console.log('Saved to MongoDB:', JSON.stringify(saved.products, null, 2));

            return res.status(200).json({ message: 'Saved successfully', products });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (error) {
        console.error('Lucky wheel API error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

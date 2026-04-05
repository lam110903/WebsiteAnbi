import mongoose from 'mongoose';

const MONGODB_MANAGE_SHOP_URI = process.env.MONGODB_MANAGE_SHOP_URI || process.env.MONGODB_URI || '';

type GlobalWithMongooseManage = typeof globalThis & { mongooseManage?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } };
const cachedManage = (global as GlobalWithMongooseManage).mongooseManage || { conn: null, promise: null };

async function connectDBManage() {
  if (!MONGODB_MANAGE_SHOP_URI) {
    throw new Error('Vui lòng thiết lập biến môi trường MONGODB_MANAGE_SHOP_URI hoặc MONGODB_URI');
  }

  if (cachedManage.conn) return cachedManage.conn;

  if (!cachedManage.promise) {
    const opts = { bufferCommands: true, maxPoolSize: 10 };
    cachedManage.promise = mongoose.connect(MONGODB_MANAGE_SHOP_URI, opts);
  }

  try {
    cachedManage.conn = await cachedManage.promise;
    (global as GlobalWithMongooseManage).mongooseManage = cachedManage;
    return cachedManage.conn;
  } catch (error) {
    cachedManage.promise = null;
    throw error;
  }
}

export default connectDBManage;

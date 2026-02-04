import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || '';

type GlobalWithMongoose = typeof globalThis & { mongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } };
const cached = (global as GlobalWithMongoose).mongoose || { conn: null, promise: null };

async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('Vui lòng thiết lập biến môi trường MONGODB_URI');
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: true,
      maxPoolSize: 10,
    };
    cached.promise = mongoose.connect(MONGODB_URI, opts);
  }

  try {
    cached.conn = await cached.promise;
    (global as GlobalWithMongoose).mongoose = cached;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}

export default connectDB;

import mongoose from 'mongoose';

// Serverless-safe connection cache — persists across warm invocations
const cache: { promise: Promise<void> | null; isConnected: boolean } = {
  promise: null,
  isConnected: false,
};

const connectDB = async (): Promise<void> => {
  // Already connected — return immediately (warm invocation)
  if (cache.isConnected && mongoose.connection.readyState === 1) return;

  // A connection attempt is already in flight — await it
  if (cache.promise) {
    await cache.promise;
    return;
  }

  const MONGO_URI = process.env.MONGO_URI;
  if (!MONGO_URI) {
    throw new Error('MONGO_URI environment variable is not defined.');
  }

  cache.promise = mongoose
    .connect(MONGO_URI, { bufferCommands: false })
    .then((conn) => {
      cache.isConnected = true;
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    })
    .catch((err) => {
      cache.promise = null; // allow retry on next request
      console.error('❌ MongoDB connection failed:', err);
      throw err;
    });

  await cache.promise;
};

export default connectDB;

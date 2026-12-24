import mongoose from 'mongoose';

const globalForMongoose = globalThis.__wmsMongoose || {
  conn: null,
  promise: null,
};

globalThis.__wmsMongoose = globalForMongoose;

export async function connectDB() {
  if (globalForMongoose.conn && mongoose.connection.readyState === 1) {
    return globalForMongoose.conn;
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'wms_db';

  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  if (!globalForMongoose.promise) {
    mongoose.set('strictQuery', true);
    globalForMongoose.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
        maxPoolSize: 20,
        minPoolSize: 4,
        maxIdleTimeMS: 60_000,
        serverSelectionTimeoutMS: 10_000,
        socketTimeoutMS: 30_000,
      })
      .then((m) => m)
      .catch((err) => {
        globalForMongoose.promise = null;
        throw err;
      });
  }

  globalForMongoose.conn = await globalForMongoose.promise;
  return globalForMongoose.conn;
}

/**
 * Executes a callback inside a MongoDB multi-document transaction.
 * MongoDB Atlas and replica sets support transactions natively.
 * If the deployment does not support transactions (standalone mongod in local dev),
 * it explicitly throws unless `allowNonTransactionalFallback` is set via env
 * `ALLOW_NON_TRANSACTIONAL_DEV=true`, rather than silently pretending atomicity.
 */
export async function withTransaction(fn) {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        result = await fn(session);
      },
      {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      }
    );
    return result;
  } catch (err) {
    const isTxnUnsupported =
      err?.code === 20 ||
      /Transaction numbers are only allowed on a replica set member or mongos/i.test(
        err?.message || ''
      );
    if (isTxnUnsupported && process.env.ALLOW_NON_TRANSACTIONAL_DEV === 'true') {
      return await fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export function isValidObjectId(id) {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
}

export function toObjectId(id) {
  return new mongoose.Types.ObjectId(id);
}

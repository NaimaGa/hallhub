const mongoose = require('mongoose');

let connectionPromise;

const connectDB = async (mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI) => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState !== 2) {
    connectionPromise = undefined;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  if (!mongoUri) {
    throw new Error('MONGODB_URI is required');
  }

  connectionPromise = mongoose
    .connect(mongoUri)
    .then(() => {
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = undefined;
      throw error;
    });

  return connectionPromise;
};

const disconnectDB = async () => {
  connectionPromise = undefined;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = { connectDB, disconnectDB };

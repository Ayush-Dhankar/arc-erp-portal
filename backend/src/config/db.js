const mongoose = require('mongoose');

const DEFAULT_DB_NAME = 'autism_erp';

const connectDB = async () => {
  const uri = (process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();
  if (!uri) {
    throw new Error('MONGO_URI is not set in backend/.env');
  }

  if (uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster>')) {
    throw new Error(
      'Please replace the placeholder MONGO_URI in backend/.env with your actual MongoDB Atlas connection string.'
    );
  }

  const dbName = (process.env.MONGO_DB_NAME || DEFAULT_DB_NAME).trim();

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, { dbName });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;

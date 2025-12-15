const mongoose = require('mongoose');

const connectDb = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI missing in environment');
  }

  await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB || undefined
  });

  console.log('MongoDB connected');
};

module.exports = connectDb;





import { MongoClient } from 'mongodb';

const uri = import.meta.env.MONGO_URI;
let client = null;
let clientPromise = null;

export const connectMongoDB = async () => {
  if (clientPromise) {
    return clientPromise;
  }

  client = new MongoClient(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  clientPromise = client.connect();
  return clientPromise;
};

export const getMongoClient = async () => {
  if (!client) {
    await connectMongoDB();
  }
  return client;
};

export const getDatabase = async (dbName) => {
  const client = await getMongoClient();
  return client.db(dbName);
};
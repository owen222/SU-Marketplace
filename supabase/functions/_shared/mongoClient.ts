import { MongoClient } from "npm:mongodb@6.3";

let cachedClient: MongoClient | null = null;

export async function getMongoClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const mongoUri = Deno.env.get('MONGODB_URI');

  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  cachedClient = new MongoClient(mongoUri);
  await cachedClient.connect();
  return cachedClient;
}

export function getDatabase(dbName?: string) {
  const name = dbName || Deno.env.get('MONGODB_DB_NAME') || 'myDatabase';
  return getMongoClient().then(client => client.db(name));
}

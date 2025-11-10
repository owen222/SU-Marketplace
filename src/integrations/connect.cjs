// import { MongoClient, Db } from "mongodb";
import dotenv from "dotenv";
dotenv.config();
// const { MongoClient, ServerApiVersion } = require('mongodb');
// const uri = import.meta.env.ATLAS_URI;;
require("dotenv").config({path: "./.env"})
const uri = process.env.ATLAS_URI

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    console.log("MONGODB_URI:", process.env.MONGODB_URI);

    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    // await client.db("ecommerce").command({ ping: 1 });
    const collections = await client.db("ecommerce").collections()
    collections.forEach((collection) => console.log(collections.namespace.collection))
    console.log("Pinged your deployment. You successfully connected to MongoDB!")
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
}
run().catch(console.dir);


// const { MongoClient, ServerApiVersion } = require('mongodb');
// const uri = "mongodb+srv://root:ilovesit2025@inf2003cluster.nhpthq1.mongodb.net/?appName=INF2003Cluster";

// // Create a MongoClient with a MongoClientOptions object to set the Stable API version
// const client = new MongoClient(uri, {
//   serverApi: {
//     version: ServerApiVersion.v1,
//     strict: true,
//     deprecationErrors: true,
//   }
// });

// async function run() {
//   try {
//     // Connect the client to the server	(optional starting in v4.7)
//     await client.connect();
//     // Send a ping to confirm a successful connection
//     await client.db("ecommerce").command({ ping: 1 });
//     console.log("Pinged your deployment. You successfully connected to MongoDB!");
//   } finally {
//     // Ensures that the client will close when you finish/error
//     await client.close();
//   }
// }
// run().catch(console.dir);

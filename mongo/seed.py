from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017")
db = client["marketplace"]

# TODO: insert reviews, shipment events, analytics later
print("MongoDB seed script placeholder.")

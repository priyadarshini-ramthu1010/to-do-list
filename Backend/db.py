import os
import pymongo
from dotenv import load_dotenv

# Load environment variables from the .env file
load_dotenv()

# Get connection string, fallback to local MongoDB if not specified
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/")

# Connect to MongoDB Atlas or local MongoDB
client = pymongo.MongoClient(MONGODB_URI, serverSelectionTimeoutMS=2000)

# Select database and collection
db = client["todo_db"]
tasks_collection = db["tasks"]

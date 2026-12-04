"""Portfolio DB — MongoDB connection and .env loading.

Stores content in the Atlas cluster (same one as Girly) under a separate
database name so the two projects never mix data.
"""

import os

from pymongo import MongoClient

HERE = os.path.dirname(os.path.abspath(__file__))


def load_dotenv(path=None):
    """Load KEY=VALUE pairs into the environment (existing vars win)."""
    if path is None:
        path = os.path.join(os.path.dirname(HERE), ".env")
    if not os.path.isfile(path):
        return
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key, value = key.strip(), value.strip()
                if key and key not in os.environ:
                    os.environ[key] = value
    except OSError as err:
        print("[portfolio] could not read .env:", err)


load_dotenv()

MONGO_URI = os.environ.get(
    "MONGO_URI", os.environ.get("GIRLY_MONGO_URI", "mongodb://localhost:27017")
)
MONGO_DB = os.environ.get("MONGO_DB", "portfolio")

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=8000)
db = client[MONGO_DB]

profile = db["profile"]
projects = db["projects"]
admins = db["admins"]
sessions = db["sessions"]
inquiries = db["inquiries"]

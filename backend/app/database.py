"""
database.py
-----------
Creates the connection to the database.

- If the DATABASE_URL environment variable is set (in production), we use it
  (PostgreSQL on Render / Neon).
- If it is NOT set (on your laptop), we fall back to a simple SQLite file
  called "patients.db" so you can run the app with zero setup.
"""

import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Read variables from the ".env" file (if it exists) into os.environ
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL") or "sqlite:///./patients.db"

# Some hosts (e.g. Render) give URLs starting with "postgres://",
# but SQLAlchemy needs "postgresql://". Fix it if needed.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# SQLite needs one extra setting to work with FastAPI (multiple threads)
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

# The "engine" is the actual connection to the database
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)

# A "session" is one conversation with the database (used once per request)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

# All our table classes (models) inherit from Base
Base = declarative_base()


def get_db():
    """
    Gives a database session to an API route, and closes it when the
    request is finished. FastAPI calls this for us using Depends(get_db).
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@db:5432/tinytwitter")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database model
class Tweet(Base):
    __tablename__ = "tweets"
    
    id = Column(Integer, primary_key=True, index=True)
    author = Column(String(100), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# Create tables
Base.metadata.create_all(bind=engine)

# Pydantic models
class TweetCreate(BaseModel):
    author: str
    content: str

class TweetUpdate(BaseModel):
    author: str
    content: str

class TweetResponse(BaseModel):
    id: int
    author: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True

# FastAPI app
app = FastAPI(title="TinyTwitter API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Root endpoint - serve HTML
@app.get("/")
async def read_root():
    return FileResponse("static/index.html")

# CREATE - Post a new tweet
@app.post("/api/tweets", response_model=TweetResponse)
async def create_tweet(tweet: TweetCreate):
    db = SessionLocal()
    try:
        db_tweet = Tweet(author=tweet.author, content=tweet.content)
        db.add(db_tweet)
        db.commit()
        db.refresh(db_tweet)
        return db_tweet
    finally:
        db.close()

# READ - Get all tweets
@app.get("/api/tweets", response_model=list[TweetResponse])
async def get_tweets():
    db = SessionLocal()
    try:
        tweets = db.query(Tweet).order_by(Tweet.created_at.desc()).all()
        return tweets
    finally:
        db.close()

# READ - Get a single tweet
@app.get("/api/tweets/{tweet_id}", response_model=TweetResponse)
async def get_tweet(tweet_id: int):
    db = SessionLocal()
    try:
        tweet = db.query(Tweet).filter(Tweet.id == tweet_id).first()
        if tweet is None:
            raise HTTPException(status_code=404, detail="Tweet not found")
        return tweet
    finally:
        db.close()

# UPDATE - Edit a tweet
@app.put("/api/tweets/{tweet_id}", response_model=TweetResponse)
async def update_tweet(tweet_id: int, tweet: TweetUpdate):
    db = SessionLocal()
    try:
        db_tweet = db.query(Tweet).filter(Tweet.id == tweet_id).first()
        if db_tweet is None:
            raise HTTPException(status_code=404, detail="Tweet not found")
        
        db_tweet.author = tweet.author
        db_tweet.content = tweet.content
        db.commit()
        db.refresh(db_tweet)
        return db_tweet
    finally:
        db.close()

# DELETE - Remove a tweet
@app.delete("/api/tweets/{tweet_id}")
async def delete_tweet(tweet_id: int):
    db = SessionLocal()
    try:
        db_tweet = db.query(Tweet).filter(Tweet.id == tweet_id).first()
        if db_tweet is None:
            raise HTTPException(status_code=404, detail="Tweet not found")
        
        db.delete(db_tweet)
        db.commit()
        return {"message": "Tweet deleted successfully"}
    finally:
        db.close()

from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timedelta
from bson import ObjectId
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Pydantic Models
class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate
    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)
    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")

class ChatMessage(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    message: str
    response: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    action_type: Optional[str] = None

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class Email(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    sender: str
    subject: str
    body: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    read: bool = False
    summary: Optional[str] = None
    priority: str = "medium"

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class CalendarEvent(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    attendees: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class Task(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    title: str
    description: Optional[str] = None
    status: str = "pending"  # pending, in_progress, completed
    priority: str = "medium"  # low, medium, high
    due_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class Meeting(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    title: str
    date: datetime
    attendees: List[str]
    notes: str
    minutes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class Document(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    title: str
    content: str
    summary: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class DashboardStats(BaseModel):
    total_emails: int
    unread_emails: int
    today_meetings: int
    pending_tasks: int
    completed_tasks: int

# Initialize AI Chat
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

def get_ai_chat(session_id: str):
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message="""You are an AI Executive Secretary for a CEO. You help with:
- Scheduling and calendar management
- Email summarization and drafting
- Task management
- Meeting minutes generation
- Document summarization
- Executive insights and recommendations

Be professional, concise, and proactive. When users ask you to perform actions, 
acknowledge and explain what you would do."""
    ).with_model("openai", "gpt-4o-mini")
    return chat

# API Routes
@api_router.get("/")
async def root():
    return {"message": "AI Secretary API", "status": "running"}

# Chat endpoints
@api_router.post("/chat", response_model=ChatMessage)
async def send_chat_message(message: ChatMessage):
    try:
        chat = get_ai_chat("ceo_session")
        user_message = UserMessage(text=message.message)
        response = await chat.send_message(user_message)
        
        message.response = response
        message.timestamp = datetime.utcnow()
        
        # Save to database
        result = await db.chat_history.insert_one(message.dict(by_alias=True, exclude={"id"}))
        message.id = str(result.inserted_id)
        
        return message
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/chat/history", response_model=List[ChatMessage])
async def get_chat_history(limit: int = 50):
    messages = await db.chat_history.find().sort("timestamp", -1).limit(limit).to_list(limit)
    for msg in messages:
        msg["_id"] = str(msg["_id"])
    return messages

# Email endpoints
@api_router.get("/emails", response_model=List[Email])
async def get_emails():
    emails = await db.emails.find().sort("timestamp", -1).to_list(100)
    for email in emails:
        email["_id"] = str(email["_id"])
    return emails

@api_router.post("/emails", response_model=Email)
async def create_email(email: Email):
    result = await db.emails.insert_one(email.dict(by_alias=True, exclude={"id"}))
    email.id = str(result.inserted_id)
    return email

@api_router.post("/emails/{email_id}/summarize")
async def summarize_email(email_id: str):
    try:
        email_doc = await db.emails.find_one({"_id": ObjectId(email_id)})
        if not email_doc:
            raise HTTPException(status_code=404, detail="Email not found")
        
        chat = get_ai_chat("email_summary")
        prompt = f"Summarize this email in 2-3 sentences:\n\nFrom: {email_doc['sender']}\nSubject: {email_doc['subject']}\n\n{email_doc['body']}"
        user_message = UserMessage(text=prompt)
        summary = await chat.send_message(user_message)
        
        await db.emails.update_one({"_id": ObjectId(email_id)}, {"$set": {"summary": summary}})
        
        return {"summary": summary}
    except Exception as e:
        logging.error(f"Email summarization error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/emails/draft")
async def draft_email(request: dict):
    try:
        chat = get_ai_chat("email_draft")
        prompt = f"Draft a professional email with the following details:\n\nTo: {request.get('to', 'Recipient')}\nSubject: {request.get('subject', '')}\nContext: {request.get('context', '')}"
        user_message = UserMessage(text=prompt)
        draft = await chat.send_message(user_message)
        
        return {"draft": draft}
    except Exception as e:
        logging.error(f"Email drafting error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.patch("/emails/{email_id}/read")
async def mark_email_read(email_id: str):
    result = await db.emails.update_one({"_id": ObjectId(email_id)}, {"$set": {"read": True}})
    return {"success": result.modified_count > 0}

# Calendar endpoints
@api_router.get("/calendar", response_model=List[CalendarEvent])
async def get_calendar_events(start_date: Optional[str] = None, end_date: Optional[str] = None):
    query = {}
    if start_date and end_date:
        query["start_time"] = {
            "$gte": datetime.fromisoformat(start_date),
            "$lte": datetime.fromisoformat(end_date)
        }
    
    events = await db.calendar_events.find(query).sort("start_time", 1).to_list(100)
    for event in events:
        event["_id"] = str(event["_id"])
    return events

@api_router.post("/calendar", response_model=CalendarEvent)
async def create_calendar_event(event: CalendarEvent):
    result = await db.calendar_events.insert_one(event.dict(by_alias=True, exclude={"id"}))
    event.id = str(result.inserted_id)
    return event

@api_router.delete("/calendar/{event_id}")
async def delete_calendar_event(event_id: str):
    result = await db.calendar_events.delete_one({"_id": ObjectId(event_id)})
    return {"success": result.deleted_count > 0}

# Task endpoints
@api_router.get("/tasks", response_model=List[Task])
async def get_tasks():
    tasks = await db.tasks.find().sort("created_at", -1).to_list(100)
    for task in tasks:
        task["_id"] = str(task["_id"])
    return tasks

@api_router.post("/tasks", response_model=Task)
async def create_task(task: Task):
    result = await db.tasks.insert_one(task.dict(by_alias=True, exclude={"id"}))
    task.id = str(result.inserted_id)
    return task

@api_router.patch("/tasks/{task_id}")
async def update_task(task_id: str, updates: dict):
    result = await db.tasks.update_one({"_id": ObjectId(task_id)}, {"$set": updates})
    return {"success": result.modified_count > 0}

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    result = await db.tasks.delete_one({"_id": ObjectId(task_id)})
    return {"success": result.deleted_count > 0}

# Meeting endpoints
@api_router.post("/meetings/minutes")
async def generate_meeting_minutes(request: dict):
    try:
        chat = get_ai_chat("meeting_minutes")
        prompt = f"""Generate professional meeting minutes for:
        
Meeting: {request.get('title', 'Team Meeting')}
Date: {request.get('date', datetime.utcnow().strftime('%Y-%m-%d'))}
Attendees: {', '.join(request.get('attendees', []))}
Notes: {request.get('notes', '')}

Format: Key Points, Action Items, Next Steps"""
        user_message = UserMessage(text=prompt)
        minutes = await chat.send_message(user_message)
        
        return {"minutes": minutes}
    except Exception as e:
        logging.error(f"Meeting minutes error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Document endpoints
@api_router.post("/documents/summarize")
async def summarize_document(request: dict):
    try:
        chat = get_ai_chat("document_summary")
        prompt = f"Provide a comprehensive summary of this document:\n\nTitle: {request.get('title', 'Document')}\n\n{request.get('content', '')}"
        user_message = UserMessage(text=prompt)
        summary = await chat.send_message(user_message)
        
        return {"summary": summary}
    except Exception as e:
        logging.error(f"Document summarization error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Dashboard endpoints
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    total_emails = await db.emails.count_documents({})
    unread_emails = await db.emails.count_documents({"read": False})
    
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    today_meetings = await db.calendar_events.count_documents({
        "start_time": {"$gte": today_start, "$lt": today_end}
    })
    
    pending_tasks = await db.tasks.count_documents({"status": {"$ne": "completed"}})
    completed_tasks = await db.tasks.count_documents({"status": "completed"})
    
    return DashboardStats(
        total_emails=total_emails,
        unread_emails=unread_emails,
        today_meetings=today_meetings,
        pending_tasks=pending_tasks,
        completed_tasks=completed_tasks
    )

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

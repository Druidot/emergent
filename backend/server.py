from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# --- Models ---
class Negotiation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    label: str
    status: str  # "active" | "confirmed"
    color: str

class Feature(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    section: str

class CalendarEvent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    time: str
    title: str
    subtitle: str
    accent_override: Optional[str] = None

class DriveItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # "folder" | "pdf" | "doc"
    color: str

class AgentLog(BaseModel):
    timestamp: str
    source: str
    message: str
    is_success: bool = False

class DashboardResponse(BaseModel):
    negotiations: List[Negotiation]
    features: List[Feature]

class CalendarResponse(BaseModel):
    events: List[CalendarEvent]

class DriveResponse(BaseModel):
    used_tb: float
    total_tb: float
    items: List[DriveItem]

class AgentLogResponse(BaseModel):
    logs: List[AgentLog]

# --- Seed Data ---
NEGOTIATIONS = [
    Negotiation(label="Meeting: Acme Corp (Talking to Sarah's AI)", status="active", color="#F59E0B"),
    Negotiation(label="Flight: BA-294 Confirmed", status="confirmed", color="#10B981"),
]

FEATURES = [
    Feature(id="email", title="Email Manager", description="Auto-responses & priority sorting.", icon="mail", section="Communication Suite"),
    Feature(id="call", title="Call Handler", description="Screening & transcription.", icon="phone", section="Communication Suite"),
    Feature(id="message", title="Message Manager", description="Unified chat inbox.", icon="message-circle", section="Communication Suite"),
    Feature(id="voicemail", title="Voicemail AI", description="Audio-to-task conversion.", icon="voicemail", section="Communication Suite"),
    Feature(id="calendar", title="Smart Calendar", description="Slot optimization.", icon="calendar", section="Scheduling & Documents"),
    Feature(id="rag", title="RAG Search", description="Deep document query.", icon="search", section="Scheduling & Documents"),
    Feature(id="doc", title="Doc Processing", description="Extracts key info.", icon="file-text", section="Scheduling & Documents"),
    Feature(id="transcription", title="Transcription", description="Multi-speaker ID.", icon="mic", section="Scheduling & Documents"),
    Feature(id="travel", title="Travel Planning", description="Flight/Hotel booking.", icon="plane", section="Business & AI"),
    Feature(id="expense", title="Expense Tracking", description="OCR receipt scanning.", icon="receipt", section="Business & AI"),
    Feature(id="research", title="Research Assistant", description="Web verification & synthesis.", icon="globe", section="Business & AI"),
    Feature(id="translation", title="Translation", description="100+ Languages.", icon="languages", section="Business & AI"),
]

CALENDAR_EVENTS = [
    CalendarEvent(time="09:00 AM", title="Team Standup", subtitle="Zoom Room A"),
    CalendarEvent(time="10:30 AM", title="Client Call: TechSoft", subtitle="Negotiation Phase"),
    CalendarEvent(time="01:00 PM", title="Lunch with Sarah", subtitle="Rescheduled by Agent"),
    CalendarEvent(time="03:00 PM", title="Deep Work Block", subtitle="Do Not Disturb Active", accent_override="#F59E0B"),
]

DRIVE_ITEMS = [
    DriveItem(name="Financials", type="folder", color="#F59E0B"),
    DriveItem(name="Legal Docs", type="folder", color="#3B82F6"),
    DriveItem(name="Marketing", type="folder", color="#10B981"),
    DriveItem(name="Board Decks", type="folder", color="#8B5CF6"),
    DriveItem(name="Q3_Report.pdf", type="pdf", color="#EF4444"),
    DriveItem(name="Notes.docx", type="doc", color="#3B82F6"),
]

AGENT_LOGS = [
    AgentLog(timestamp="10:02:41", source="AGENT_CORE", message="Initiating handshake with Acme_Corp_AI"),
    AgentLog(timestamp="10:02:42", source="NET", message="Secure channel established (TLS 1.3)"),
    AgentLog(timestamp="10:02:45", source="AGENT_CORE", message="Proposed time slot: Tue 14:00 GMT"),
    AgentLog(timestamp="10:02:48", source="EXTERNAL", message="Counter-proposal received: Wed 10:00 GMT"),
    AgentLog(timestamp="10:02:49", source="AGENT_CORE", message="Checking calendar constraints..."),
    AgentLog(timestamp="10:02:50", source="AGENT_CORE", message="Slot available. Accepting counter-proposal."),
    AgentLog(timestamp="10:02:51", source="SYSTEM", message="Meeting booked. Calendar updated."),
    AgentLog(timestamp="10:02:52", source="SYSTEM", message="SUCCESS: Negotiation Complete.", is_success=True),
]

# --- Routes ---
@api_router.get("/")
async def root():
    return {"message": "AI Secretary API v9.0"}

@api_router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard():
    return DashboardResponse(negotiations=NEGOTIATIONS, features=FEATURES)

@api_router.get("/calendar", response_model=CalendarResponse)
async def get_calendar():
    return CalendarResponse(events=CALENDAR_EVENTS)

@api_router.get("/drive", response_model=DriveResponse)
async def get_drive():
    return DriveResponse(used_tb=4.2, total_tb=10.0, items=DRIVE_ITEMS)

@api_router.get("/agents", response_model=AgentLogResponse)
async def get_agents():
    return AgentLogResponse(logs=AGENT_LOGS)

@api_router.post("/demo")
async def run_demo(feature_name: str = "Feature"):
    return {"status": "success", "feature": feature_name, "message": f"{feature_name} processed successfully."}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

from fastapi import FastAPI, APIRouter, UploadFile, File as FastAPIFile
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import subprocess
import base64
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "qwen2.5:1.5b"

app = FastAPI()
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


# ========================
# MODELS
# ========================
class Negotiation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    label: str
    status: str
    color: str

class Feature(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    section: str

class DashboardResponse(BaseModel):
    negotiations: List[Negotiation]
    features: List[Feature]

class AgentLog(BaseModel):
    timestamp: str
    source: str
    message: str
    is_success: bool = False

class AgentLogResponse(BaseModel):
    logs: List[AgentLog]

# Calendar
class CalendarEventCreate(BaseModel):
    time: str
    title: str
    subtitle: str = ""
    accent_override: Optional[str] = None

class CalendarEventUpdate(BaseModel):
    time: Optional[str] = None
    title: Optional[str] = None
    subtitle: Optional[str] = None
    accent_override: Optional[str] = None

class CalendarEventOut(BaseModel):
    id: str
    time: str
    title: str
    subtitle: str
    accent_override: Optional[str] = None

# Drive / Files
class DriveFileOut(BaseModel):
    id: str
    name: str
    type: str
    color: str
    size_bytes: int = 0
    created_at: str = ""
    has_content: bool = False

class DriveResponse(BaseModel):
    used_bytes: int
    total_bytes: int
    items: List[DriveFileOut]

class DriveUploadRequest(BaseModel):
    content_base64: str = ""

# AI
class AITranslateRequest(BaseModel):
    text: str
    target_language: str = "French"

class AIResearchRequest(BaseModel):
    query: str

class AIEmailDraftRequest(BaseModel):
    subject: str
    context: str = ""

class AISummarizeRequest(BaseModel):
    text: str

class AIRagSearchRequest(BaseModel):
    query: str

class AIResponse(BaseModel):
    result: str
    model: str = OLLAMA_MODEL

# Google OAuth Settings
class GoogleAuthSettings(BaseModel):
    client_id: str
    client_secret: str = ""

class GoogleAuthStatus(BaseModel):
    configured: bool
    client_id_set: bool
    connected: bool = False


# ========================
# SEED DATA (static)
# ========================
NEGOTIATIONS = [
    Negotiation(label="Meeting: Acme Corp (Talking to Sarah's AI)", status="active", color="#F59E0B"),
    Negotiation(label="Flight: BA-294 Confirmed", status="confirmed", color="#10B981"),
]

FEATURES = [
    Feature(id="email", title="Email Manager", description="AI-powered email drafts.", icon="mail", section="Communication Suite"),
    Feature(id="call", title="Call Handler", description="Screening & transcription.", icon="phone", section="Communication Suite"),
    Feature(id="message", title="Message Manager", description="Unified chat inbox.", icon="message-circle", section="Communication Suite"),
    Feature(id="voicemail", title="Voicemail AI", description="Audio-to-task conversion.", icon="voicemail", section="Communication Suite"),
    Feature(id="calendar", title="Smart Calendar", description="CRUD + AI optimization.", icon="calendar", section="Scheduling & Documents"),
    Feature(id="rag", title="RAG Search", description="Search uploaded documents.", icon="search", section="Scheduling & Documents"),
    Feature(id="doc", title="Doc Processing", description="AI summarization.", icon="file-text", section="Scheduling & Documents"),
    Feature(id="transcription", title="Transcription", description="Multi-speaker ID.", icon="mic", section="Scheduling & Documents"),
    Feature(id="travel", title="Travel Planning", description="Flight/Hotel research.", icon="plane", section="Business & AI"),
    Feature(id="expense", title="Expense Tracking", description="OCR receipt scanning.", icon="receipt", section="Business & AI"),
    Feature(id="research", title="Research Assistant", description="AI-powered research.", icon="globe", section="Business & AI"),
    Feature(id="translation", title="Translation", description="100+ Languages via AI.", icon="languages", section="Business & AI"),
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

SEED_EVENTS = [
    {"time": "09:00 AM", "title": "Team Standup", "subtitle": "Zoom Room A"},
    {"time": "10:30 AM", "title": "Client Call: TechSoft", "subtitle": "Negotiation Phase"},
    {"time": "01:00 PM", "title": "Lunch with Sarah", "subtitle": "Rescheduled by Agent"},
    {"time": "03:00 PM", "title": "Deep Work Block", "subtitle": "Do Not Disturb Active", "accent_override": "#F59E0B"},
]

SEED_FILES = [
    {"name": "Financials", "type": "folder", "color": "#F59E0B"},
    {"name": "Legal Docs", "type": "folder", "color": "#3B82F6"},
    {"name": "Marketing", "type": "folder", "color": "#10B981"},
    {"name": "Board Decks", "type": "folder", "color": "#8B5CF6"},
    {"name": "Q3_Report.pdf", "type": "pdf", "color": "#EF4444"},
    {"name": "Notes.docx", "type": "doc", "color": "#3B82F6"},
]


# ========================
# OLLAMA HELPER
# ========================
async def ollama_generate(prompt: str, system: str = "You are a helpful AI secretary assistant. Be concise and professional.") -> str:
    try:
        async with httpx.AsyncClient(timeout=60.0) as hc:
            resp = await hc.post(f"{OLLAMA_URL}/api/generate", json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "system": system,
                "stream": False,
            })
            resp.raise_for_status()
            return resp.json().get("response", "No response generated.")
    except Exception as e:
        logger.error(f"Ollama error: {e}")
        return f"AI temporarily unavailable. Error: {str(e)[:100]}"


# ========================
# STARTUP - seed data
# ========================
@app.on_event("startup")
async def startup():
    # Ensure Ollama is running
    try:
        async with httpx.AsyncClient(timeout=5.0) as hc:
            await hc.get(f"{OLLAMA_URL}/api/tags")
        logger.info("Ollama is running")
    except Exception:
        logger.warning("Ollama not running, attempting to start...")
        try:
            subprocess.Popen(["ollama", "serve"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            logger.info("Ollama started")
        except Exception as e:
            logger.error(f"Could not start Ollama: {e}")

    # Seed calendar events if empty
    count = await db.calendar_events.count_documents({})
    if count == 0:
        for evt in SEED_EVENTS:
            await db.calendar_events.insert_one({
                "id": str(uuid.uuid4()),
                "time": evt["time"],
                "title": evt["title"],
                "subtitle": evt.get("subtitle", ""),
                "accent_override": evt.get("accent_override"),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        logger.info("Seeded calendar events")

    # Seed drive files if empty
    fcount = await db.drive_files.count_documents({})
    if fcount == 0:
        for f in SEED_FILES:
            await db.drive_files.insert_one({
                "id": str(uuid.uuid4()),
                "name": f["name"],
                "type": f["type"],
                "color": f["color"],
                "size_bytes": 0,
                "content": "",
                "text_content": "",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        logger.info("Seeded drive files")


# ========================
# ROUTES - Dashboard & Agents (static)
# ========================
@api_router.get("/")
async def root():
    return {"message": "AI Secretary API v9.0", "ai_model": OLLAMA_MODEL}

@api_router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard():
    return DashboardResponse(negotiations=NEGOTIATIONS, features=FEATURES)

@api_router.get("/agents", response_model=AgentLogResponse)
async def get_agents():
    return AgentLogResponse(logs=AGENT_LOGS)


# ========================
# ROUTES - Calendar CRUD
# ========================
@api_router.get("/calendar/events")
async def list_events():
    docs = await db.calendar_events.find({}, {"_id": 0}).to_list(100)
    return {"events": docs}

@api_router.post("/calendar/events")
async def create_event(body: CalendarEventCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "time": body.time,
        "title": body.title,
        "subtitle": body.subtitle,
        "accent_override": body.accent_override,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.calendar_events.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/calendar/events/{event_id}")
async def update_event(event_id: str, body: CalendarEventUpdate):
    updates = {k: v for k, v in body.dict().items() if v is not None}
    if not updates:
        return {"error": "No fields to update"}
    await db.calendar_events.update_one({"id": event_id}, {"$set": updates})
    doc = await db.calendar_events.find_one({"id": event_id}, {"_id": 0})
    return doc or {"error": "Event not found"}

@api_router.delete("/calendar/events/{event_id}")
async def delete_event(event_id: str):
    result = await db.calendar_events.delete_one({"id": event_id})
    return {"deleted": result.deleted_count > 0}


# ========================
# ROUTES - Drive / File Upload
# ========================
@api_router.get("/drive/files")
async def list_files():
    docs = await db.drive_files.find({}, {"_id": 0, "content": 0, "text_content": 0}).to_list(200)
    total_bytes = sum(d.get("size_bytes", 0) for d in docs)
    items = []
    for d in docs:
        items.append({
            "id": d["id"],
            "name": d["name"],
            "type": d["type"],
            "color": d.get("color", "#3B82F6"),
            "size_bytes": d.get("size_bytes", 0),
            "created_at": d.get("created_at", ""),
            "has_content": d.get("size_bytes", 0) > 0,
        })
    return {"used_bytes": total_bytes, "total_bytes": 10_000_000_000, "items": items}

class DriveUploadRequest(BaseModel):
    content_base64: str = ""

@api_router.post("/drive/upload")
async def upload_file(name: str, file_type: str = "doc", color: str = "#3B82F6", body: DriveUploadRequest = None):
    content_base64 = body.content_base64 if body else ""
    size_bytes = len(base64.b64decode(content_base64)) if content_base64 else 0
    # Try to extract text for RAG
    text_content = ""
    if content_base64:
        try:
            raw = base64.b64decode(content_base64)
            text_content = raw.decode("utf-8", errors="ignore")[:50000]
        except Exception:
            text_content = ""

    doc = {
        "id": str(uuid.uuid4()),
        "name": name,
        "type": file_type,
        "color": color,
        "size_bytes": size_bytes,
        "content": content_base64[:500000],  # limit stored content
        "text_content": text_content,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.drive_files.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("content", None)
    doc.pop("text_content", None)
    return doc

@api_router.post("/drive/upload-multipart")
async def upload_file_multipart(file: UploadFile = FastAPIFile(...)):
    raw = await file.read()
    content_b64 = base64.b64encode(raw).decode("utf-8")
    ext = (file.filename or "file").rsplit(".", 1)[-1].lower()
    file_type = "pdf" if ext == "pdf" else "doc" if ext in ("doc", "docx", "txt") else "file"
    color_map = {"pdf": "#EF4444", "doc": "#3B82F6", "file": "#8B5CF6"}
    text_content = ""
    try:
        text_content = raw.decode("utf-8", errors="ignore")[:50000]
    except Exception:
        pass
    doc = {
        "id": str(uuid.uuid4()),
        "name": file.filename or "Uploaded File",
        "type": file_type,
        "color": color_map.get(file_type, "#3B82F6"),
        "size_bytes": len(raw),
        "content": content_b64[:500000],
        "text_content": text_content,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.drive_files.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("content", None)
    doc.pop("text_content", None)
    return doc

@api_router.delete("/drive/files/{file_id}")
async def delete_file(file_id: str):
    result = await db.drive_files.delete_one({"id": file_id})
    return {"deleted": result.deleted_count > 0}

@api_router.get("/drive/files/{file_id}/download")
async def download_file(file_id: str):
    doc = await db.drive_files.find_one({"id": file_id}, {"_id": 0})
    if not doc:
        return {"error": "File not found"}
    return {"name": doc["name"], "content_base64": doc.get("content", ""), "type": doc["type"]}


# ========================
# ROUTES - AI (Ollama / Qwen)
# ========================
@api_router.get("/ai/status")
async def ai_status():
    try:
        async with httpx.AsyncClient(timeout=5.0) as hc:
            resp = await hc.get(f"{OLLAMA_URL}/api/tags")
            models = resp.json().get("models", [])
            return {"status": "online", "model": OLLAMA_MODEL, "models_available": [m["name"] for m in models]}
    except Exception:
        return {"status": "offline", "model": OLLAMA_MODEL, "models_available": []}

@api_router.post("/ai/translate", response_model=AIResponse)
async def ai_translate(body: AITranslateRequest):
    prompt = f"Translate the following text to {body.target_language}. Only output the translation, nothing else.\n\nText: {body.text}"
    result = await ollama_generate(prompt, system="You are a professional translator. Output only the translated text.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/research", response_model=AIResponse)
async def ai_research(body: AIResearchRequest):
    prompt = f"Research and provide a comprehensive but concise summary about: {body.query}\n\nProvide key facts, recent developments, and important context in 3-5 bullet points."
    result = await ollama_generate(prompt, system="You are a research assistant. Provide factual, well-organized information.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/email-draft", response_model=AIResponse)
async def ai_email_draft(body: AIEmailDraftRequest):
    prompt = f"Draft a professional email about: {body.subject}"
    if body.context:
        prompt += f"\n\nAdditional context: {body.context}"
    prompt += "\n\nWrite a complete email with subject line, greeting, body, and sign-off."
    result = await ollama_generate(prompt, system="You are a professional email writer. Write clear, concise, professional emails.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/summarize", response_model=AIResponse)
async def ai_summarize(body: AISummarizeRequest):
    prompt = f"Summarize the following text concisely, highlighting the key points:\n\n{body.text[:5000]}"
    result = await ollama_generate(prompt, system="You are a document summarizer. Provide clear, concise summaries.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/rag-search", response_model=AIResponse)
async def ai_rag_search(body: AIRagSearchRequest):
    # Search uploaded documents for relevant text
    docs = await db.drive_files.find(
        {"text_content": {"$regex": body.query, "$options": "i"}},
        {"_id": 0, "name": 1, "text_content": 1}
    ).to_list(5)

    if not docs:
        # Fallback: search all docs and let AI determine relevance
        all_docs = await db.drive_files.find(
            {"text_content": {"$ne": ""}},
            {"_id": 0, "name": 1, "text_content": 1}
        ).to_list(10)
        if all_docs:
            context = "\n\n".join([f"[{d['name']}]: {d['text_content'][:1000]}" for d in all_docs])
            prompt = f"Based on the following documents, answer this query: {body.query}\n\nDocuments:\n{context}"
        else:
            return AIResponse(result="No documents uploaded yet. Upload files to the Drive to enable RAG search.")
    else:
        context = "\n\n".join([f"[{d['name']}]: {d['text_content'][:1000]}" for d in docs])
        prompt = f"Based on the following documents, answer this query: {body.query}\n\nDocuments:\n{context}"

    result = await ollama_generate(prompt, system="You are a document search assistant. Answer questions based on the provided document context.")
    return AIResponse(result=result.strip())


# ========================
# ROUTES - Google OAuth Settings
# ========================
@api_router.post("/settings/google")
async def save_google_settings(body: GoogleAuthSettings):
    await db.settings.update_one(
        {"key": "google_oauth"},
        {"$set": {"key": "google_oauth", "client_id": body.client_id, "client_secret": body.client_secret}},
        upsert=True
    )
    return {"status": "saved"}

@api_router.get("/settings/google")
async def get_google_settings():
    doc = await db.settings.find_one({"key": "google_oauth"}, {"_id": 0})
    if doc:
        return GoogleAuthStatus(configured=True, client_id_set=bool(doc.get("client_id")))
    return GoogleAuthStatus(configured=False, client_id_set=False)

@api_router.delete("/settings/google")
async def delete_google_settings():
    await db.settings.delete_one({"key": "google_oauth"})
    return {"status": "deleted"}


# ========================
# ROUTES - Legacy compatibility
# ========================
@api_router.get("/calendar")
async def get_calendar_legacy():
    docs = await db.calendar_events.find({}, {"_id": 0}).to_list(100)
    return {"events": docs}

@api_router.get("/drive")
async def get_drive_legacy():
    docs = await db.drive_files.find({}, {"_id": 0, "content": 0, "text_content": 0}).to_list(200)
    total_bytes = sum(d.get("size_bytes", 0) for d in docs)
    items = []
    for d in docs:
        items.append({
            "id": d["id"],
            "name": d["name"],
            "type": d["type"],
            "color": d.get("color", "#3B82F6"),
            "size_bytes": d.get("size_bytes", 0),
            "created_at": d.get("created_at", ""),
            "has_content": d.get("size_bytes", 0) > 0,
        })
    return {"used_bytes": total_bytes, "total_bytes": 10_000_000_000, "items": items}


# ========================
# APP SETUP
# ========================
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

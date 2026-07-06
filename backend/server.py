from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, base64, uuid, time, jwt, bcrypt, smtplib, imaplib
import email as email_lib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from datetime import datetime, timezone, timedelta
from cryptography.fernet import Fernet
import httpx
from collections import defaultdict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

OLLAMA_URL = os.environ.get('OLLAMA_URL', 'http://localhost:11434')
OLLAMA_MODEL = os.environ.get('OLLAMA_MODEL', 'qwen2.5:1.5b')
JWT_SECRET = os.environ['JWT_SECRET']
ENCRYPTION_KEY = os.environ['ENCRYPTION_KEY']

_fernet = Fernet(ENCRYPTION_KEY.encode())
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


# ========================
# RATE LIMITER
# ========================
class RateLimiter:
    def __init__(self):
        self.requests: Dict[str, list] = defaultdict(list)

    def check(self, key: str, max_requests: int = 30, window: int = 60) -> bool:
        now = time.time()
        self.requests[key] = [t for t in self.requests[key] if now - t < window]
        if len(self.requests[key]) >= max_requests:
            return False
        self.requests[key].append(now)
        return True

rate_limiter = RateLimiter()


# ========================
# AUTH HELPERS
# ========================
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str) -> str:
    return jwt.encode({"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(days=7)}, JWT_SECRET, algorithm="HS256")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(401, "Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

def encrypt_password(password: str) -> str:
    return _fernet.encrypt(password.encode()).decode()

def decrypt_password(encrypted: str) -> str:
    return _fernet.decrypt(encrypted.encode()).decode()


# ========================
# MODELS
# ========================
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str = ""

class LoginRequest(BaseModel):
    email: str
    password: str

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

class DriveUploadRequest(BaseModel):
    content_base64: str = ""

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

class EmailConnectorCreate(BaseModel):
    email: str
    password: str
    provider: str = "gmail"
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    imap_host: Optional[str] = None
    imap_port: Optional[int] = None
    display_name: str = ""

class EmailSendRequest(BaseModel):
    connector_id: str
    to: str
    subject: str
    body: str


# ========================
# SEED DATA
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

EMAIL_PRESETS = {
    "gmail": {"smtp_host": "smtp.gmail.com", "smtp_port": 587, "imap_host": "imap.gmail.com", "imap_port": 993, "label": "Gmail (App Password required)"},
    "outlook": {"smtp_host": "smtp-mail.outlook.com", "smtp_port": 587, "imap_host": "outlook.office365.com", "imap_port": 993, "label": "Outlook / Hotmail"},
    "yahoo": {"smtp_host": "smtp.mail.yahoo.com", "smtp_port": 587, "imap_host": "imap.mail.yahoo.com", "imap_port": 993, "label": "Yahoo Mail"},
    "custom": {"smtp_host": "", "smtp_port": 587, "imap_host": "", "imap_port": 993, "label": "Custom SMTP/IMAP"},
}


# ========================
# OLLAMA HELPER
# ========================
async def ollama_generate(prompt: str, system: str = "You are a helpful AI secretary assistant. Be concise and professional.") -> str:
    try:
        async with httpx.AsyncClient(timeout=60.0) as hc:
            resp = await hc.post(f"{OLLAMA_URL}/api/generate", json={"model": OLLAMA_MODEL, "prompt": prompt, "system": system, "stream": False})
            resp.raise_for_status()
            return resp.json().get("response", "No response generated.")
    except httpx.ConnectError:
        return "[AI Offline] Qwen 2.5 is not running. Start Ollama locally with: ollama serve && ollama pull qwen2.5:1.5b"
    except httpx.TimeoutException:
        return "[AI Timeout] The AI model took too long to respond. Try a shorter prompt."
    except Exception as e:
        logger.error(f"Ollama error: {e}")
        return f"[AI Unavailable] Local AI engine not reachable. Ensure Ollama is running on port 11434."


# ========================
# STARTUP
# ========================
@app.on_event("startup")
async def startup():
    # Check if Ollama is available (optional - app works without it)
    try:
        async with httpx.AsyncClient(timeout=5.0) as hc:
            await hc.get(f"{OLLAMA_URL}/api/tags")
        logger.info("Ollama is running — AI features enabled")
    except Exception:
        logger.info("Ollama not available — AI features will show offline message. To enable: install Ollama and run 'ollama serve && ollama pull qwen2.5:1.5b'")

    # Seed admin user
    if await db.users.count_documents({}) == 0:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": "admin@secretary.ai",
            "password_hash": hash_password("admin123"),
            "name": "Admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user: admin@secretary.ai / admin123")

    if await db.calendar_events.count_documents({}) == 0:
        for evt in [
            {"time": "09:00 AM", "title": "Team Standup", "subtitle": "Zoom Room A"},
            {"time": "10:30 AM", "title": "Client Call: TechSoft", "subtitle": "Negotiation Phase"},
            {"time": "01:00 PM", "title": "Lunch with Sarah", "subtitle": "Rescheduled by Agent"},
            {"time": "03:00 PM", "title": "Deep Work Block", "subtitle": "Do Not Disturb Active", "accent_override": "#F59E0B"},
        ]:
            await db.calendar_events.insert_one({"id": str(uuid.uuid4()), **evt, "created_at": datetime.now(timezone.utc).isoformat()})
        logger.info("Seeded calendar events")

    if await db.drive_files.count_documents({}) == 0:
        for f in [
            {"name": "Financials", "type": "folder", "color": "#F59E0B"},
            {"name": "Legal Docs", "type": "folder", "color": "#3B82F6"},
            {"name": "Marketing", "type": "folder", "color": "#10B981"},
            {"name": "Board Decks", "type": "folder", "color": "#8B5CF6"},
            {"name": "Q3_Report.pdf", "type": "pdf", "color": "#EF4444"},
            {"name": "Notes.docx", "type": "doc", "color": "#3B82F6"},
        ]:
            await db.drive_files.insert_one({"id": str(uuid.uuid4()), **f, "size_bytes": 0, "content": "", "text_content": "", "created_at": datetime.now(timezone.utc).isoformat()})
        logger.info("Seeded drive files")


# ========================
# AUTH ROUTES (public)
# ========================
@api_router.post("/auth/register")
async def register(body: RegisterRequest):
    existing = await db.users.find_one({"email": body.email})
    if existing:
        raise HTTPException(400, "Email already registered")
    user_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": user_id, "email": body.email,
        "password_hash": hash_password(body.password),
        "name": body.name or body.email.split("@")[0],
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    token = create_token(user_id, body.email)
    return {"token": token, "user": {"id": user_id, "email": body.email, "name": body.name}}

@api_router.post("/auth/login")
async def login(body: LoginRequest):
    user = await db.users.find_one({"email": body.email}, {"_id": 0})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_token(user["id"], user["email"])
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user.get("name", "")}}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    doc = await db.users.find_one({"id": user["sub"]}, {"_id": 0, "password_hash": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return doc

@api_router.delete("/auth/account")
async def delete_account(user=Depends(get_current_user)):
    """Delete user account and all associated data (Google Play requirement)"""
    user_id = user["sub"]
    # Delete user's email connectors
    await db.email_connectors.delete_many({"user_id": user_id})
    # Delete user account
    result = await db.users.delete_one({"id": user_id})
    return {"deleted": result.deleted_count > 0, "message": "Account and all associated data permanently deleted"}


# ========================
# RATE LIMIT MIDDLEWARE
# ========================
@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    path = request.url.path
    if "/ai/" in path:
        if not rate_limiter.check(f"ai:{client_ip}", max_requests=10, window=60):
            return JSONResponse(status_code=429, content={"detail": "Too many AI requests. Try again later."})
    elif "/auth/" in path:
        if not rate_limiter.check(f"auth:{client_ip}", max_requests=10, window=60):
            return JSONResponse(status_code=429, content={"detail": "Too many auth attempts. Try again later."})
    else:
        if not rate_limiter.check(f"api:{client_ip}", max_requests=60, window=60):
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded."})
    response = await call_next(request)
    return response


# ========================
# PUBLIC ROUTES
# ========================
@api_router.get("/")
async def root():
    return {"message": "AI Secretary API v9.0", "ai_model": OLLAMA_MODEL}

@api_router.get("/ai/status")
async def ai_status():
    try:
        async with httpx.AsyncClient(timeout=5.0) as hc:
            resp = await hc.get(f"{OLLAMA_URL}/api/tags")
            models = resp.json().get("models", [])
            return {"status": "online", "model": OLLAMA_MODEL, "models_available": [m["name"] for m in models]}
    except Exception:
        return {"status": "offline", "model": OLLAMA_MODEL, "models_available": []}

@api_router.get("/connectors/presets")
async def get_email_presets():
    return {"presets": EMAIL_PRESETS}


# ========================
# PROTECTED ROUTES (require auth)
# ========================
@api_router.get("/dashboard")
async def get_dashboard(user=Depends(get_current_user)):
    return DashboardResponse(negotiations=NEGOTIATIONS, features=FEATURES)

@api_router.get("/agents")
async def get_agents(user=Depends(get_current_user)):
    return {"logs": [l.dict() for l in AGENT_LOGS]}

# Calendar CRUD
@api_router.get("/calendar/events")
async def list_events(user=Depends(get_current_user)):
    docs = await db.calendar_events.find({}, {"_id": 0}).to_list(100)
    return {"events": docs}

@api_router.post("/calendar/events")
async def create_event(body: CalendarEventCreate, user=Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "time": body.time, "title": body.title, "subtitle": body.subtitle, "accent_override": body.accent_override, "created_at": datetime.now(timezone.utc).isoformat()}
    await db.calendar_events.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/calendar/events/{event_id}")
async def update_event(event_id: str, body: CalendarEventUpdate, user=Depends(get_current_user)):
    updates = {k: v for k, v in body.dict().items() if v is not None}
    if not updates:
        return {"error": "No fields to update"}
    await db.calendar_events.update_one({"id": event_id}, {"$set": updates})
    doc = await db.calendar_events.find_one({"id": event_id}, {"_id": 0})
    return doc or {"error": "Not found"}

@api_router.delete("/calendar/events/{event_id}")
async def delete_event(event_id: str, user=Depends(get_current_user)):
    result = await db.calendar_events.delete_one({"id": event_id})
    return {"deleted": result.deleted_count > 0}

# Drive
@api_router.get("/drive/files")
async def list_files(user=Depends(get_current_user)):
    docs = await db.drive_files.find({}, {"_id": 0, "content": 0, "text_content": 0}).to_list(200)
    total_bytes = sum(d.get("size_bytes", 0) for d in docs)
    items = [{"id": d["id"], "name": d["name"], "type": d["type"], "color": d.get("color", "#3B82F6"), "size_bytes": d.get("size_bytes", 0), "created_at": d.get("created_at", ""), "has_content": d.get("size_bytes", 0) > 0} for d in docs]
    return {"used_bytes": total_bytes, "total_bytes": 10_000_000_000, "items": items}

@api_router.post("/drive/upload")
async def upload_file(name: str, file_type: str = "doc", color: str = "#3B82F6", body: DriveUploadRequest = None, user=Depends(get_current_user)):
    content_base64 = body.content_base64 if body else ""
    size_bytes = len(base64.b64decode(content_base64)) if content_base64 else 0
    text_content = ""
    if content_base64:
        try:
            text_content = base64.b64decode(content_base64).decode("utf-8", errors="ignore")[:50000]
        except Exception:
            pass
    doc = {"id": str(uuid.uuid4()), "name": name, "type": file_type, "color": color, "size_bytes": size_bytes, "content": content_base64[:500000], "text_content": text_content, "created_at": datetime.now(timezone.utc).isoformat()}
    await db.drive_files.insert_one(doc)
    doc.pop("_id", None); doc.pop("content", None); doc.pop("text_content", None)
    return doc

@api_router.delete("/drive/files/{file_id}")
async def delete_file(file_id: str, user=Depends(get_current_user)):
    result = await db.drive_files.delete_one({"id": file_id})
    return {"deleted": result.deleted_count > 0}

# AI
@api_router.post("/ai/translate", response_model=AIResponse)
async def ai_translate(body: AITranslateRequest, user=Depends(get_current_user)):
    result = await ollama_generate(f"Translate to {body.target_language}. Only output the translation:\n\n{body.text}", "You are a professional translator.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/research", response_model=AIResponse)
async def ai_research(body: AIResearchRequest, user=Depends(get_current_user)):
    result = await ollama_generate(f"Research and summarize: {body.query}\n\nProvide key facts in 3-5 bullet points.", "You are a research assistant.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/email-draft", response_model=AIResponse)
async def ai_email_draft(body: AIEmailDraftRequest, user=Depends(get_current_user)):
    prompt = f"Draft a professional email about: {body.subject}"
    if body.context:
        prompt += f"\nContext: {body.context}"
    result = await ollama_generate(prompt, "You are a professional email writer.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/summarize", response_model=AIResponse)
async def ai_summarize(body: AISummarizeRequest, user=Depends(get_current_user)):
    result = await ollama_generate(f"Summarize concisely:\n\n{body.text[:5000]}", "You are a document summarizer.")
    return AIResponse(result=result.strip())

@api_router.post("/ai/rag-search", response_model=AIResponse)
async def ai_rag_search(body: AIRagSearchRequest, user=Depends(get_current_user)):
    docs = await db.drive_files.find({"text_content": {"$regex": body.query, "$options": "i"}}, {"_id": 0, "name": 1, "text_content": 1}).to_list(5)
    if not docs:
        docs = await db.drive_files.find({"text_content": {"$ne": ""}}, {"_id": 0, "name": 1, "text_content": 1}).to_list(10)
    if not docs:
        return AIResponse(result="No documents uploaded yet. Upload files to enable RAG search.")
    context = "\n\n".join([f"[{d['name']}]: {d['text_content'][:1000]}" for d in docs])
    result = await ollama_generate(f"Based on these documents, answer: {body.query}\n\n{context}", "You are a document search assistant.")
    return AIResponse(result=result.strip())

# Email Connectors
@api_router.get("/connectors")
async def list_connectors(user=Depends(get_current_user)):
    docs = await db.email_connectors.find({"user_id": user["sub"]}, {"_id": 0, "password_encrypted": 0}).to_list(20)
    return {"connectors": docs}

@api_router.post("/connectors")
async def create_connector(body: EmailConnectorCreate, user=Depends(get_current_user)):
    preset = EMAIL_PRESETS.get(body.provider, EMAIL_PRESETS["custom"])
    smtp_host = body.smtp_host or preset["smtp_host"]
    smtp_port = body.smtp_port or preset["smtp_port"]
    imap_host = body.imap_host or preset["imap_host"]
    imap_port = body.imap_port or preset["imap_port"]
    doc = {"id": str(uuid.uuid4()), "user_id": user["sub"], "email": body.email, "password_encrypted": encrypt_password(body.password), "provider": body.provider, "display_name": body.display_name or body.email.split("@")[0], "smtp_host": smtp_host, "smtp_port": smtp_port, "imap_host": imap_host, "imap_port": imap_port, "connected": False, "last_error": "", "created_at": datetime.now(timezone.utc).isoformat()}
    try:
        server = smtplib.SMTP(smtp_host, smtp_port, timeout=10)
        server.starttls()
        server.login(body.email, body.password)
        server.quit()
        doc["connected"] = True
    except Exception as e:
        doc["last_error"] = str(e)[:200]
    await db.email_connectors.insert_one(doc)
    doc.pop("_id", None); doc.pop("password_encrypted", None)
    return doc

@api_router.delete("/connectors/{connector_id}")
async def delete_connector(connector_id: str, user=Depends(get_current_user)):
    result = await db.email_connectors.delete_one({"id": connector_id, "user_id": user["sub"]})
    return {"deleted": result.deleted_count > 0}

@api_router.post("/connectors/{connector_id}/test")
async def test_connector(connector_id: str, user=Depends(get_current_user)):
    doc = await db.email_connectors.find_one({"id": connector_id, "user_id": user["sub"]}, {"_id": 0})
    if not doc:
        return {"error": "Not found"}
    try:
        pw = decrypt_password(doc["password_encrypted"])
        s = smtplib.SMTP(doc["smtp_host"], doc["smtp_port"], timeout=10)
        s.starttls(); s.login(doc["email"], pw); s.quit()
        await db.email_connectors.update_one({"id": connector_id}, {"$set": {"connected": True, "last_error": ""}})
        return {"status": "connected", "message": "SMTP connection successful"}
    except Exception as e:
        err = str(e)[:200]
        await db.email_connectors.update_one({"id": connector_id}, {"$set": {"connected": False, "last_error": err}})
        return {"status": "failed", "message": err}

@api_router.post("/email/send")
async def send_email(body: EmailSendRequest, user=Depends(get_current_user)):
    doc = await db.email_connectors.find_one({"id": body.connector_id, "user_id": user["sub"]}, {"_id": 0})
    if not doc:
        return {"error": "Connector not found"}
    try:
        pw = decrypt_password(doc["password_encrypted"])
        msg = MIMEMultipart()
        msg["From"] = doc["email"]; msg["To"] = body.to; msg["Subject"] = body.subject
        msg.attach(MIMEText(body.body, "plain"))
        s = smtplib.SMTP(doc["smtp_host"], doc["smtp_port"], timeout=15)
        s.starttls(); s.login(doc["email"], pw); s.send_message(msg); s.quit()
        return {"status": "sent", "message": f"Email sent to {body.to}"}
    except Exception as e:
        return {"status": "failed", "error": str(e)[:200]}

@api_router.get("/email/inbox/{connector_id}")
async def get_inbox(connector_id: str, limit: int = 10, user=Depends(get_current_user)):
    doc = await db.email_connectors.find_one({"id": connector_id, "user_id": user["sub"]}, {"_id": 0})
    if not doc:
        return {"error": "Not found"}
    try:
        pw = decrypt_password(doc["password_encrypted"])
        mail = imaplib.IMAP4_SSL(doc["imap_host"], doc["imap_port"])
        mail.login(doc["email"], pw)
        mail.select("INBOX")
        _, msg_nums = mail.search(None, "ALL")
        msg_ids = msg_nums[0].split()[-limit:]
        messages = []
        for mid in reversed(msg_ids):
            _, msg_data = mail.fetch(mid, "(RFC822)")
            raw = msg_data[0][1]
            parsed = email_lib.message_from_bytes(raw)
            body_text = ""
            if parsed.is_multipart():
                for part in parsed.walk():
                    if part.get_content_type() == "text/plain":
                        body_text = part.get_payload(decode=True).decode(errors="ignore")[:500]
                        break
            else:
                body_text = parsed.get_payload(decode=True).decode(errors="ignore")[:500]
            messages.append({"id": mid.decode(), "from": parsed.get("From", "Unknown"), "subject": parsed.get("Subject", "(No subject)"), "date": parsed.get("Date", ""), "body_preview": body_text[:200]})
        mail.logout()
        return {"messages": messages, "count": len(messages)}
    except Exception as e:
        return {"messages": [], "error": str(e)[:200]}

# Legacy compat (also protected)
@api_router.get("/calendar")
async def get_calendar_legacy(user=Depends(get_current_user)):
    docs = await db.calendar_events.find({}, {"_id": 0}).to_list(100)
    return {"events": docs}

@api_router.get("/drive")
async def get_drive_legacy(user=Depends(get_current_user)):
    docs = await db.drive_files.find({}, {"_id": 0, "content": 0, "text_content": 0}).to_list(200)
    total_bytes = sum(d.get("size_bytes", 0) for d in docs)
    items = [{"id": d["id"], "name": d["name"], "type": d["type"], "color": d.get("color", "#3B82F6"), "size_bytes": d.get("size_bytes", 0), "created_at": d.get("created_at", ""), "has_content": d.get("size_bytes", 0) > 0} for d in docs]
    return {"used_bytes": total_bytes, "total_bytes": 10_000_000_000, "items": items}


# ========================
# APP SETUP
# ========================
app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

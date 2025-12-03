import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

async def seed_data():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Clearing existing data...")
    await db.emails.delete_many({})
    await db.calendar_events.delete_many({})
    await db.tasks.delete_many({})
    
    print("Seeding emails...")
    emails = [
        {
            "sender": "john.smith@company.com",
            "subject": "Q1 Budget Review Meeting",
            "body": "Hi, I wanted to discuss the Q1 budget allocations for our department. Can we schedule a meeting this week? I have some concerns about the marketing budget that I'd like to address. Please let me know your availability.",
            "timestamp": datetime.utcnow() - timedelta(hours=2),
            "read": False,
            "priority": "high"
        },
        {
            "sender": "sarah.johnson@partner.com",
            "subject": "Partnership Proposal",
            "body": "Dear CEO, I'm reaching out to discuss a potential strategic partnership between our companies. We believe there's significant synergy in our products and markets. Would you be available for a call next week to explore this opportunity?",
            "timestamp": datetime.utcnow() - timedelta(hours=5),
            "read": False,
            "priority": "high"
        },
        {
            "sender": "hr@company.com",
            "subject": "New Hire Onboarding Schedule",
            "body": "The new hires for the engineering team will start on Monday. We've prepared their onboarding schedule and orientation materials. Please find the attached schedule for your review.",
            "timestamp": datetime.utcnow() - timedelta(days=1),
            "read": True,
            "priority": "medium"
        },
        {
            "sender": "finance@company.com",
            "subject": "Monthly Financial Report - November",
            "body": "Please find attached the monthly financial report for November. Revenue is up 15% compared to last month, and we're tracking well against our annual targets. Key highlights include strong performance in the APAC region.",
            "timestamp": datetime.utcnow() - timedelta(days=2),
            "read": True,
            "priority": "medium"
        },
        {
            "sender": "marketing@company.com",
            "subject": "Campaign Performance Update",
            "body": "Our latest marketing campaign has exceeded expectations with a 25% increase in conversions. The social media engagement has been particularly strong. We'd like to discuss scaling this campaign.",
            "timestamp": datetime.utcnow() - timedelta(hours=8),
            "read": False,
            "priority": "low"
        }
    ]
    await db.emails.insert_many(emails)
    
    print("Seeding calendar events...")
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    events = [
        {
            "title": "Executive Team Meeting",
            "description": "Weekly executive team sync to discuss company priorities and roadmap",
            "start_time": today + timedelta(hours=9),
            "end_time": today + timedelta(hours=10),
            "location": "Conference Room A",
            "attendees": ["cfo@company.com", "cto@company.com", "coo@company.com"],
            "created_at": datetime.utcnow()
        },
        {
            "title": "Board Meeting",
            "description": "Quarterly board meeting to review financials and strategic initiatives",
            "start_time": today + timedelta(hours=14),
            "end_time": today + timedelta(hours=16),
            "location": "Virtual - Zoom",
            "attendees": ["board@company.com"],
            "created_at": datetime.utcnow()
        },
        {
            "title": "Product Launch Review",
            "description": "Review progress on upcoming product launch",
            "start_time": today + timedelta(days=1, hours=10),
            "end_time": today + timedelta(days=1, hours=11),
            "location": "Conference Room B",
            "attendees": ["product@company.com", "marketing@company.com"],
            "created_at": datetime.utcnow()
        }
    ]
    await db.calendar_events.insert_many(events)
    
    print("Seeding tasks...")
    tasks = [
        {
            "title": "Review Q4 Performance Report",
            "description": "Analyze Q4 results and prepare insights for board meeting",
            "status": "pending",
            "priority": "high",
            "created_at": datetime.utcnow()
        },
        {
            "title": "Approve Marketing Budget",
            "description": "Review and approve the proposed marketing budget for next quarter",
            "status": "pending",
            "priority": "high",
            "created_at": datetime.utcnow()
        },
        {
            "title": "Interview Senior Engineer Candidates",
            "description": "Conduct final interviews for senior engineering positions",
            "status": "in_progress",
            "priority": "medium",
            "created_at": datetime.utcnow()
        },
        {
            "title": "Sign Partnership Agreement",
            "description": "Review and sign the partnership agreement with TechCorp",
            "status": "pending",
            "priority": "high",
            "created_at": datetime.utcnow()
        },
        {
            "title": "Prepare Investor Presentation",
            "description": "Create presentation for upcoming investor meeting",
            "status": "pending",
            "priority": "medium",
            "created_at": datetime.utcnow()
        },
        {
            "title": "Update Company Vision Doc",
            "description": "Revise company vision document for 2025",
            "status": "completed",
            "priority": "low",
            "created_at": datetime.utcnow() - timedelta(days=2)
        }
    ]
    await db.tasks.insert_many(tasks)
    
    print("✅ Sample data seeded successfully!")
    print(f"- {len(emails)} emails")
    print(f"- {len(events)} calendar events")
    print(f"- {len(tasks)} tasks")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_data())

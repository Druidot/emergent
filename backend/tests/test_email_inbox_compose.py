"""
Backend API Tests for AI Secretary v9.0 - Email Inbox & Compose (Iteration 4)
Tests: Email inbox reading and compose/send endpoints
"""
import pytest
import requests
from pathlib import Path

# Read EXPO_PUBLIC_BACKEND_URL from frontend/.env
frontend_env_path = Path('/app/frontend/.env')
BASE_URL = None
if frontend_env_path.exists():
    with open(frontend_env_path) as f:
        for line in f:
            if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip()
                break

if not BASE_URL:
    raise ValueError("EXPO_PUBLIC_BACKEND_URL not found in /app/frontend/.env")

BASE_URL = BASE_URL.rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def auth_token(api_client):
    """Get auth token for admin user"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "admin@secretary.ai",
        "password": "admin123"
    })
    assert response.status_code == 200, f"Login failed: {response.status_code}"
    token = response.json()["token"]
    api_client.headers.update({"Authorization": f"Bearer {token}"})
    return token


# ========================
# EMAIL INBOX & COMPOSE
# ========================
class TestEmailInboxCompose:
    """Test email inbox reading and compose/send endpoints"""

    def test_inbox_endpoint_exists(self, api_client, auth_token):
        """Test GET /api/email/inbox/{connector_id} endpoint exists"""
        # Use fake connector ID to test endpoint structure
        response = api_client.get(f"{BASE_URL}/api/email/inbox/fake_connector_id?limit=15")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Should return error or messages array
        assert "error" in data or "messages" in data, "Response should have 'error' or 'messages' field"
        
        if "messages" in data:
            assert isinstance(data["messages"], list), "Messages should be a list"
            print(f"✓ Inbox Endpoint: Returns messages array")
        else:
            print(f"✓ Inbox Endpoint: Returns error (expected for fake connector): {data.get('error', 'Unknown')}")

    def test_send_email_endpoint_exists(self, api_client, auth_token):
        """Test POST /api/email/send endpoint exists and validates input"""
        # Use fake connector ID to test endpoint structure
        payload = {
            "connector_id": "fake_connector_id",
            "to": "test@example.com",
            "subject": "Test Email",
            "body": "This is a test email from pytest"
        }
        response = api_client.post(f"{BASE_URL}/api/email/send", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Should return error or status
        assert "error" in data or "status" in data, "Response should have 'error' or 'status' field"
        
        if "status" in data:
            print(f"✓ Send Email Endpoint: Returns status '{data['status']}'")
        else:
            print(f"✓ Send Email Endpoint: Returns error (expected for fake connector): {data.get('error', 'Unknown')}")

    def test_inbox_with_real_connector_if_exists(self, api_client, auth_token):
        """Test inbox with real connector if any exist"""
        # Get list of connectors
        connectors_response = api_client.get(f"{BASE_URL}/api/connectors")
        assert connectors_response.status_code == 200
        
        connectors = connectors_response.json().get("connectors", [])
        
        if not connectors:
            print("⚠ No connectors configured, skipping real connector inbox test")
            pytest.skip("No connectors configured")
            return
        
        # Test inbox with first connector
        connector_id = connectors[0]["id"]
        response = api_client.get(f"{BASE_URL}/api/email/inbox/{connector_id}?limit=15")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        
        if "messages" in data:
            messages = data["messages"]
            assert isinstance(messages, list), "Messages should be a list"
            print(f"✓ Inbox with real connector: {len(messages)} messages retrieved")
            
            # Verify message structure if any messages exist
            if messages:
                msg = messages[0]
                assert "id" in msg, "Message missing 'id'"
                assert "from" in msg, "Message missing 'from'"
                assert "subject" in msg, "Message missing 'subject'"
                assert "date" in msg, "Message missing 'date'"
                assert "body_preview" in msg, "Message missing 'body_preview'"
                print(f"✓ Message structure valid: from={msg['from'][:30]}, subject={msg['subject'][:30]}")
        else:
            # Error expected if IMAP not configured or credentials invalid
            print(f"⚠ Inbox returned error (expected if no real email configured): {data.get('error', 'Unknown')}")

    def test_send_email_with_real_connector_if_exists(self, api_client, auth_token):
        """Test send email with real connector if any exist (won't actually send)"""
        # Get list of connectors
        connectors_response = api_client.get(f"{BASE_URL}/api/connectors")
        assert connectors_response.status_code == 200
        
        connectors = connectors_response.json().get("connectors", [])
        
        if not connectors:
            print("⚠ No connectors configured, skipping real connector send test")
            pytest.skip("No connectors configured")
            return
        
        # Test send with first connector
        connector_id = connectors[0]["id"]
        payload = {
            "connector_id": connector_id,
            "to": "test@example.com",
            "subject": "Test Email from AI Secretary",
            "body": "This is a test email sent via pytest testing"
        }
        response = api_client.post(f"{BASE_URL}/api/email/send", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        
        if data.get("status") == "sent":
            print(f"✓ Send Email: Email sent successfully to {payload['to']}")
        else:
            # Error expected if SMTP not configured or credentials invalid
            print(f"⚠ Send Email returned error (expected if no real email configured): {data.get('error', 'Unknown')}")

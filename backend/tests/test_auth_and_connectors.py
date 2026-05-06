"""
Backend API Tests for AI Secretary v9.0 - Auth & Email Connectors
Tests: JWT authentication, rate limiting, encrypted email connectors, email send/inbox endpoints
"""
import pytest
import requests
import os
import time
from pathlib import Path

# Read EXPO_PUBLIC_BACKEND_URL from frontend/.env
frontend_env_path = Path('/app/frontend/.env')
BASE_URL = 'https://mobile-html-convert.preview.emergentagent.com'
if frontend_env_path.exists():
    with open(frontend_env_path) as f:
        for line in f:
            if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip()
                break

BASE_URL = BASE_URL.rstrip('/')

# Test credentials from /app/memory/test_credentials.md
ADMIN_EMAIL = "admin@secretary.ai"
ADMIN_PASSWORD = "admin123"


@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture
def admin_token(api_client):
    """Get admin JWT token for authenticated requests"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        data = response.json()
        return data.get("token")
    return None


class TestPublicEndpoints:
    """Test public endpoints that don't require authentication"""
    
    def test_root_endpoint(self, api_client):
        """Test GET /api/ returns API version"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "v9.0" in data["message"]
        print(f"✓ Root endpoint: {data['message']}")
    
    def test_ai_status_endpoint(self, api_client):
        """Test GET /api/ai/status returns Ollama status"""
        response = api_client.get(f"{BASE_URL}/api/ai/status")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "model" in data
        assert data["model"] == "qwen2.5:1.5b"
        print(f"✓ AI status: {data['status']}, model: {data['model']}")
    
    def test_connectors_presets_endpoint(self, api_client):
        """Test GET /api/connectors/presets returns email provider presets"""
        response = api_client.get(f"{BASE_URL}/api/connectors/presets")
        assert response.status_code == 200
        data = response.json()
        assert "presets" in data
        presets = data["presets"]
        assert "gmail" in presets
        assert "outlook" in presets
        assert "yahoo" in presets
        assert "custom" in presets
        print(f"✓ Email presets available: {list(presets.keys())}")


class TestAuthRegistration:
    """Test user registration endpoint"""
    
    def test_register_new_user(self, api_client):
        """Test POST /api/auth/register creates new user and returns JWT token"""
        test_email = f"test_user_{int(time.time())}@example.com"
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "name": "Test User"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == test_email
        assert data["user"]["name"] == "Test User"
        assert len(data["token"]) > 20  # JWT token should be long
        print(f"✓ User registered: {test_email}, token length: {len(data['token'])}")
    
    def test_register_duplicate_email(self, api_client):
        """Test registering with existing email returns 400"""
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL,
            "password": "anypassword",
            "name": "Duplicate"
        })
        assert response.status_code == 400
        data = response.json()
        assert "already registered" in data.get("detail", "").lower()
        print(f"✓ Duplicate email rejected: {data.get('detail')}")


class TestAuthLogin:
    """Test user login endpoint"""
    
    def test_login_with_valid_credentials(self, api_client):
        """Test POST /api/auth/login with admin@secretary.ai / admin123 returns token"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert len(data["token"]) > 20
        print(f"✓ Admin login successful, token length: {len(data['token'])}")
    
    def test_login_with_invalid_password(self, api_client):
        """Test login with wrong password returns 401"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        data = response.json()
        assert "invalid" in data.get("detail", "").lower()
        print(f"✓ Invalid password rejected: {data.get('detail')}")
    
    def test_login_with_nonexistent_email(self, api_client):
        """Test login with non-existent email returns 401"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@example.com",
            "password": "anypassword"
        })
        assert response.status_code == 401
        print(f"✓ Non-existent email rejected")


class TestProtectedEndpoints:
    """Test endpoints that require authentication"""
    
    def test_dashboard_without_token_returns_401(self, api_client):
        """Test GET /api/dashboard without token returns 401"""
        response = api_client.get(f"{BASE_URL}/api/dashboard")
        assert response.status_code == 401
        print(f"✓ Dashboard without token: 401 Unauthorized")
    
    def test_dashboard_with_valid_token_returns_data(self, api_client, admin_token):
        """Test GET /api/dashboard with valid token returns data"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        response = api_client.get(
            f"{BASE_URL}/api/dashboard",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "negotiations" in data
        assert "features" in data
        assert len(data["negotiations"]) > 0
        assert len(data["features"]) > 0
        print(f"✓ Dashboard with token: {len(data['negotiations'])} negotiations, {len(data['features'])} features")
    
    def test_dashboard_with_invalid_token_returns_401(self, api_client):
        """Test GET /api/dashboard with invalid token returns 401"""
        response = api_client.get(
            f"{BASE_URL}/api/dashboard",
            headers={"Authorization": "Bearer invalid_token_12345"}
        )
        assert response.status_code == 401
        print(f"✓ Dashboard with invalid token: 401 Unauthorized")
    
    def test_auth_me_endpoint(self, api_client, admin_token):
        """Test GET /api/auth/me returns current user info"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "email" in data
        assert data["email"] == ADMIN_EMAIL
        assert "password_hash" not in data  # Should not expose password hash
        print(f"✓ Auth me endpoint: {data['email']}")


class TestEmailConnectors:
    """Test email connector CRUD operations"""
    
    def test_list_connectors_empty(self, api_client, admin_token):
        """Test GET /api/connectors returns empty list initially"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        response = api_client.get(
            f"{BASE_URL}/api/connectors",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "connectors" in data
        print(f"✓ Connectors list: {len(data['connectors'])} items")
    
    def test_create_connector_with_encrypted_password(self, api_client, admin_token):
        """Test POST /api/connectors creates email connector with encrypted password"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        test_email = f"test_{int(time.time())}@gmail.com"
        response = api_client.post(
            f"{BASE_URL}/api/connectors",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "email": test_email,
                "password": "test_app_password_123",
                "provider": "gmail",
                "display_name": "Test Gmail"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["email"] == test_email
        assert data["provider"] == "gmail"
        assert data["display_name"] == "Test Gmail"
        assert "password_encrypted" not in data  # Should not expose encrypted password
        assert "smtp_host" in data
        assert data["smtp_host"] == "smtp.gmail.com"
        assert "connected" in data
        print(f"✓ Connector created: {test_email}, connected: {data['connected']}")
        
        # Verify connector persists by fetching list
        list_response = api_client.get(
            f"{BASE_URL}/api/connectors",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        list_data = list_response.json()
        connector_ids = [c["id"] for c in list_data["connectors"]]
        assert data["id"] in connector_ids
        print(f"✓ Connector persisted in database")
        
        return data["id"]  # Return for cleanup
    
    def test_delete_connector(self, api_client, admin_token):
        """Test DELETE /api/connectors/{id} removes connector"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        # Create a test connector first
        test_email = f"test_delete_{int(time.time())}@gmail.com"
        create_response = api_client.post(
            f"{BASE_URL}/api/connectors",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "email": test_email,
                "password": "test_password",
                "provider": "gmail"
            }
        )
        connector_id = create_response.json()["id"]
        
        # Delete the connector
        delete_response = api_client.delete(
            f"{BASE_URL}/api/connectors/{connector_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200
        data = delete_response.json()
        assert data["deleted"] == True
        print(f"✓ Connector deleted: {connector_id}")


class TestEmailEndpoints:
    """Test email send and inbox endpoints"""
    
    def test_email_send_endpoint_exists(self, api_client, admin_token):
        """Test POST /api/email/send endpoint exists (will fail without valid connector)"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        response = api_client.post(
            f"{BASE_URL}/api/email/send",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "connector_id": "fake_connector_id",
                "to": "test@example.com",
                "subject": "Test",
                "body": "Test email"
            }
        )
        # Should return 200 with error message (connector not found)
        assert response.status_code == 200
        data = response.json()
        assert "error" in data or "status" in data
        print(f"✓ Email send endpoint exists: {data}")
    
    def test_email_inbox_endpoint_exists(self, api_client, admin_token):
        """Test GET /api/email/inbox/{id} endpoint exists"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        response = api_client.get(
            f"{BASE_URL}/api/email/inbox/fake_connector_id",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        # Should return 200 with error message (connector not found)
        assert response.status_code == 200
        data = response.json()
        assert "error" in data or "messages" in data
        print(f"✓ Email inbox endpoint exists: {data}")


class TestRateLimiting:
    """Test rate limiting on AI endpoints"""
    
    def test_ai_endpoint_rate_limit(self, api_client, admin_token):
        """Test AI endpoints are limited to 10 requests per minute"""
        if not admin_token:
            pytest.skip("Could not obtain admin token")
        
        # Make 11 rapid requests to AI translate endpoint
        success_count = 0
        rate_limited = False
        
        for i in range(12):
            response = api_client.post(
                f"{BASE_URL}/api/ai/translate",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={"text": "Hello", "target_language": "French"}
            )
            if response.status_code == 200:
                success_count += 1
            elif response.status_code == 429:
                rate_limited = True
                print(f"✓ Rate limit triggered after {success_count} requests")
                break
        
        # Should hit rate limit before 12 requests
        assert rate_limited or success_count <= 10, f"Expected rate limit, but got {success_count} successful requests"
        print(f"✓ AI rate limiting working: {success_count} requests succeeded before limit")

"""
Backend API Tests for AI Secretary v9.0 - New Features (Iteration 2)
Tests: AI endpoints, Calendar CRUD, Drive CRUD, Google OAuth settings
"""
import pytest
import requests
import os
import base64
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


# ========================
# AI ENDPOINTS
# ========================
class TestAIEndpoints:
    """Test AI endpoints (Ollama/Qwen integration)"""

    def test_ai_status_online(self, api_client):
        """Test GET /api/ai/status returns online status"""
        response = api_client.get(f"{BASE_URL}/api/ai/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data, "Response missing 'status' field"
        assert "model" in data, "Response missing 'model' field"
        assert data["status"] == "online", f"Expected AI status 'online', got '{data['status']}'"
        assert "qwen2.5" in data["model"].lower(), f"Expected qwen2.5 model, got {data['model']}"
        print(f"✓ AI Status: {data['status']}, Model: {data['model']}")

    def test_ai_translate(self, api_client):
        """Test POST /api/ai/translate translates text"""
        payload = {
            "text": "Hello, how are you?",
            "target_language": "French"
        }
        response = api_client.post(f"{BASE_URL}/api/ai/translate", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "result" in data, "Response missing 'result' field"
        assert "model" in data, "Response missing 'model' field"
        assert len(data["result"]) > 0, "Translation result is empty"
        assert data["result"] != payload["text"], "Translation should differ from input"
        print(f"✓ AI Translate: '{payload['text']}' -> '{data['result'][:50]}...'")

    def test_ai_research(self, api_client):
        """Test POST /api/ai/research returns research response"""
        payload = {"query": "What is artificial intelligence?"}
        response = api_client.post(f"{BASE_URL}/api/ai/research", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "result" in data, "Response missing 'result' field"
        assert len(data["result"]) > 20, "Research result too short"
        print(f"✓ AI Research: Query '{payload['query']}' returned {len(data['result'])} chars")

    def test_ai_email_draft(self, api_client):
        """Test POST /api/ai/email-draft returns email draft"""
        payload = {
            "subject": "Meeting Request",
            "context": "Schedule a meeting next week"
        }
        response = api_client.post(f"{BASE_URL}/api/ai/email-draft", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "result" in data, "Response missing 'result' field"
        assert len(data["result"]) > 20, "Email draft too short"
        print(f"✓ AI Email Draft: Subject '{payload['subject']}' returned {len(data['result'])} chars")

    def test_ai_summarize(self, api_client):
        """Test POST /api/ai/summarize summarizes text"""
        long_text = "Artificial intelligence is transforming the world. " * 10
        payload = {"text": long_text}
        response = api_client.post(f"{BASE_URL}/api/ai/summarize", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "result" in data, "Response missing 'result' field"
        assert len(data["result"]) > 0, "Summary result is empty"
        print(f"✓ AI Summarize: {len(long_text)} chars -> {len(data['result'])} chars")

    def test_ai_rag_search_no_docs(self, api_client):
        """Test POST /api/ai/rag-search with no uploaded documents"""
        payload = {"query": "What is in the documents?"}
        response = api_client.post(f"{BASE_URL}/api/ai/rag-search", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "result" in data, "Response missing 'result' field"
        # Should return a message or search results
        assert len(data["result"]) > 0, "RAG search result is empty"
        print(f"✓ AI RAG Search: Query '{payload['query']}' returned {len(data['result'])} chars")


# ========================
# CALENDAR CRUD
# ========================
class TestCalendarCRUD:
    """Test Calendar CRUD operations with MongoDB persistence"""

    def test_list_calendar_events(self, api_client):
        """Test GET /api/calendar/events lists events"""
        response = api_client.get(f"{BASE_URL}/api/calendar/events")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "events" in data, "Response missing 'events' field"
        assert isinstance(data["events"], list), "Events should be a list"
        # Should have seeded events
        assert len(data["events"]) >= 4, f"Expected at least 4 seeded events, got {len(data['events'])}"
        print(f"✓ Calendar List: {len(data['events'])} events")

    def test_create_calendar_event_and_verify(self, api_client):
        """Test POST /api/calendar/events creates event and verify persistence"""
        create_payload = {
            "time": "05:00 PM",
            "title": "TEST_Pytest Event",
            "subtitle": "Created by pytest",
            "accent_override": "#FF5733"
        }
        
        # Create event
        create_response = api_client.post(f"{BASE_URL}/api/calendar/events", json=create_payload)
        assert create_response.status_code == 200, f"Expected 200, got {create_response.status_code}"
        
        created_event = create_response.json()
        assert "id" in created_event, "Created event missing 'id'"
        assert created_event["time"] == create_payload["time"], "Time mismatch"
        assert created_event["title"] == create_payload["title"], "Title mismatch"
        assert created_event["subtitle"] == create_payload["subtitle"], "Subtitle mismatch"
        event_id = created_event["id"]
        print(f"✓ Calendar Create: Event '{created_event['title']}' created with ID {event_id}")
        
        # Verify persistence by listing events
        list_response = api_client.get(f"{BASE_URL}/api/calendar/events")
        assert list_response.status_code == 200
        events = list_response.json()["events"]
        found = any(e["id"] == event_id for e in events)
        assert found, f"Created event {event_id} not found in list"
        print(f"✓ Calendar Persistence: Event {event_id} verified in list")

    def test_update_calendar_event_and_verify(self, api_client):
        """Test PUT /api/calendar/events/{id} updates event and verify changes"""
        # First create an event
        create_payload = {
            "time": "06:00 PM",
            "title": "TEST_Update Event",
            "subtitle": "Before update"
        }
        create_response = api_client.post(f"{BASE_URL}/api/calendar/events", json=create_payload)
        event_id = create_response.json()["id"]
        
        # Update event
        update_payload = {
            "title": "TEST_Updated Event",
            "subtitle": "After update"
        }
        update_response = api_client.put(f"{BASE_URL}/api/calendar/events/{event_id}", json=update_payload)
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        
        updated_event = update_response.json()
        assert updated_event["title"] == update_payload["title"], "Title not updated"
        assert updated_event["subtitle"] == update_payload["subtitle"], "Subtitle not updated"
        print(f"✓ Calendar Update: Event {event_id} updated")
        
        # Verify persistence
        list_response = api_client.get(f"{BASE_URL}/api/calendar/events")
        events = list_response.json()["events"]
        found_event = next((e for e in events if e["id"] == event_id), None)
        assert found_event is not None, f"Updated event {event_id} not found"
        assert found_event["title"] == update_payload["title"], "Updated title not persisted"
        print(f"✓ Calendar Update Persistence: Changes verified")

    def test_delete_calendar_event_and_verify(self, api_client):
        """Test DELETE /api/calendar/events/{id} deletes event and verify removal"""
        # First create an event
        create_payload = {
            "time": "07:00 PM",
            "title": "TEST_Delete Event",
            "subtitle": "To be deleted"
        }
        create_response = api_client.post(f"{BASE_URL}/api/calendar/events", json=create_payload)
        event_id = create_response.json()["id"]
        
        # Delete event
        delete_response = api_client.delete(f"{BASE_URL}/api/calendar/events/{event_id}")
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        delete_data = delete_response.json()
        assert "deleted" in delete_data, "Response missing 'deleted' field"
        assert delete_data["deleted"] is True, "Delete operation failed"
        print(f"✓ Calendar Delete: Event {event_id} deleted")
        
        # Verify removal
        list_response = api_client.get(f"{BASE_URL}/api/calendar/events")
        events = list_response.json()["events"]
        found = any(e["id"] == event_id for e in events)
        assert not found, f"Deleted event {event_id} still exists in list"
        print(f"✓ Calendar Delete Persistence: Event {event_id} verified removed")


# ========================
# DRIVE CRUD
# ========================
class TestDriveCRUD:
    """Test Drive file upload, list, and delete operations"""

    def test_list_drive_files(self, api_client):
        """Test GET /api/drive/files lists files with sizes"""
        response = api_client.get(f"{BASE_URL}/api/drive/files")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "items" in data, "Response missing 'items' field"
        assert "used_bytes" in data, "Response missing 'used_bytes' field"
        assert "total_bytes" in data, "Response missing 'total_bytes' field"
        assert isinstance(data["items"], list), "Items should be a list"
        # Should have seeded files
        assert len(data["items"]) >= 6, f"Expected at least 6 seeded files, got {len(data['items'])}"
        
        # Check first item structure
        if data["items"]:
            first_item = data["items"][0]
            assert "id" in first_item, "File missing 'id'"
            assert "name" in first_item, "File missing 'name'"
            assert "type" in first_item, "File missing 'type'"
            assert "size_bytes" in first_item, "File missing 'size_bytes'"
        
        print(f"✓ Drive List: {len(data['items'])} files, {data['used_bytes']} bytes used")

    def test_upload_drive_file_and_verify(self, api_client):
        """Test POST /api/drive/upload uploads file and verify persistence"""
        # Create test file content
        test_content = "This is a test document created by pytest for AI Secretary testing."
        content_base64 = base64.b64encode(test_content.encode()).decode()
        
        upload_payload = {
            "content_base64": content_base64
        }
        
        # Upload file
        upload_response = api_client.post(
            f"{BASE_URL}/api/drive/upload?name=TEST_pytest_doc.txt&file_type=doc&color=%233B82F6",
            json=upload_payload
        )
        assert upload_response.status_code == 200, f"Expected 200, got {upload_response.status_code}"
        
        uploaded_file = upload_response.json()
        assert "id" in uploaded_file, "Uploaded file missing 'id'"
        assert "name" in uploaded_file, "Uploaded file missing 'name'"
        assert uploaded_file["name"] == "TEST_pytest_doc.txt", "File name mismatch"
        assert "size_bytes" in uploaded_file, "Uploaded file missing 'size_bytes'"
        assert uploaded_file["size_bytes"] == len(test_content), f"Size mismatch: expected {len(test_content)}, got {uploaded_file['size_bytes']}"
        file_id = uploaded_file["id"]
        print(f"✓ Drive Upload: File '{uploaded_file['name']}' uploaded with ID {file_id}, size {uploaded_file['size_bytes']} bytes")
        
        # Verify persistence by listing files
        list_response = api_client.get(f"{BASE_URL}/api/drive/files")
        assert list_response.status_code == 200
        files = list_response.json()["items"]
        found_file = next((f for f in files if f["id"] == file_id), None)
        assert found_file is not None, f"Uploaded file {file_id} not found in list"
        assert found_file["size_bytes"] == len(test_content), "File size not persisted correctly"
        print(f"✓ Drive Upload Persistence: File {file_id} verified in list")

    def test_delete_drive_file_and_verify(self, api_client):
        """Test DELETE /api/drive/files/{id} deletes file and verify removal"""
        # First upload a file
        test_content = "File to be deleted by pytest"
        content_base64 = base64.b64encode(test_content.encode()).decode()
        upload_response = api_client.post(
            f"{BASE_URL}/api/drive/upload?name=TEST_delete_file.txt&file_type=doc",
            json={"content_base64": content_base64}
        )
        file_id = upload_response.json()["id"]
        
        # Delete file
        delete_response = api_client.delete(f"{BASE_URL}/api/drive/files/{file_id}")
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        delete_data = delete_response.json()
        assert "deleted" in delete_data, "Response missing 'deleted' field"
        assert delete_data["deleted"] is True, "Delete operation failed"
        print(f"✓ Drive Delete: File {file_id} deleted")
        
        # Verify removal
        list_response = api_client.get(f"{BASE_URL}/api/drive/files")
        files = list_response.json()["items"]
        found = any(f["id"] == file_id for f in files)
        assert not found, f"Deleted file {file_id} still exists in list"
        print(f"✓ Drive Delete Persistence: File {file_id} verified removed")


# ========================
# GOOGLE OAUTH SETTINGS
# ========================
class TestGoogleSettings:
    """Test Google OAuth settings save/retrieve"""

    def test_save_google_settings(self, api_client):
        """Test POST /api/settings/google saves OAuth config"""
        settings_payload = {
            "client_id": "TEST_pytest_client_id_12345",
            "client_secret": "TEST_pytest_secret_67890"
        }
        
        response = api_client.post(f"{BASE_URL}/api/settings/google", json=settings_payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data, "Response missing 'status' field"
        assert data["status"] == "saved", f"Expected status 'saved', got '{data['status']}'"
        print(f"✓ Google Settings Save: OAuth config saved")

    def test_get_google_settings(self, api_client):
        """Test GET /api/settings/google retrieves OAuth config"""
        # First save settings
        settings_payload = {
            "client_id": "TEST_pytest_client_id_99999",
            "client_secret": "TEST_pytest_secret_88888"
        }
        api_client.post(f"{BASE_URL}/api/settings/google", json=settings_payload)
        
        # Retrieve settings
        response = api_client.get(f"{BASE_URL}/api/settings/google")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "configured" in data, "Response missing 'configured' field"
        assert "client_id_set" in data, "Response missing 'client_id_set' field"
        assert data["configured"] is True, "Settings should be configured"
        assert data["client_id_set"] is True, "Client ID should be set"
        print(f"✓ Google Settings Get: configured={data['configured']}, client_id_set={data['client_id_set']}")

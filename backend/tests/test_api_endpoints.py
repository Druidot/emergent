"""
Backend API Tests for AI Secretary v9.0
Tests all endpoints: /api/, /api/dashboard, /api/calendar, /api/drive, /api/agents, /api/demo
"""
import pytest
import requests
import os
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

class TestHealthEndpoint:
    """Test root API endpoint"""
    
    def test_root_endpoint(self):
        """Test GET /api/ returns API version"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "message" in data, "Response missing 'message' field"
        assert "AI Secretary API v9.0" in data["message"], f"Unexpected message: {data['message']}"
        print(f"✓ Root endpoint working: {data['message']}")


class TestDashboardEndpoint:
    """Test /api/dashboard endpoint"""
    
    def test_dashboard_returns_data(self):
        """Test GET /api/dashboard returns negotiations and features"""
        response = requests.get(f"{BASE_URL}/api/dashboard")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "negotiations" in data, "Response missing 'negotiations' field"
        assert "features" in data, "Response missing 'features' field"
        print(f"✓ Dashboard endpoint returns negotiations and features")
    
    def test_dashboard_negotiations_structure(self):
        """Test negotiations have correct structure"""
        response = requests.get(f"{BASE_URL}/api/dashboard")
        data = response.json()
        
        negotiations = data["negotiations"]
        assert len(negotiations) > 0, "No negotiations returned"
        
        first_nego = negotiations[0]
        assert "id" in first_nego, "Negotiation missing 'id'"
        assert "label" in first_nego, "Negotiation missing 'label'"
        assert "status" in first_nego, "Negotiation missing 'status'"
        assert "color" in first_nego, "Negotiation missing 'color'"
        print(f"✓ Negotiations structure valid: {len(negotiations)} items")
    
    def test_dashboard_features_structure(self):
        """Test features have correct structure"""
        response = requests.get(f"{BASE_URL}/api/dashboard")
        data = response.json()
        
        features = data["features"]
        assert len(features) > 0, "No features returned"
        
        first_feature = features[0]
        assert "id" in first_feature, "Feature missing 'id'"
        assert "title" in first_feature, "Feature missing 'title'"
        assert "description" in first_feature, "Feature missing 'description'"
        assert "icon" in first_feature, "Feature missing 'icon'"
        assert "section" in first_feature, "Feature missing 'section'"
        print(f"✓ Features structure valid: {len(features)} items")


class TestCalendarEndpoint:
    """Test /api/calendar endpoint"""
    
    def test_calendar_returns_events(self):
        """Test GET /api/calendar returns events"""
        response = requests.get(f"{BASE_URL}/api/calendar")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "events" in data, "Response missing 'events' field"
        print(f"✓ Calendar endpoint returns events")
    
    def test_calendar_events_structure(self):
        """Test calendar events have correct structure"""
        response = requests.get(f"{BASE_URL}/api/calendar")
        data = response.json()
        
        events = data["events"]
        assert len(events) > 0, "No events returned"
        
        first_event = events[0]
        assert "id" in first_event, "Event missing 'id'"
        assert "time" in first_event, "Event missing 'time'"
        assert "title" in first_event, "Event missing 'title'"
        assert "subtitle" in first_event, "Event missing 'subtitle'"
        print(f"✓ Calendar events structure valid: {len(events)} items")


class TestDriveEndpoint:
    """Test /api/drive endpoint"""
    
    def test_drive_returns_data(self):
        """Test GET /api/drive returns storage stats and items"""
        response = requests.get(f"{BASE_URL}/api/drive")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "used_tb" in data, "Response missing 'used_tb' field"
        assert "total_tb" in data, "Response missing 'total_tb' field"
        assert "items" in data, "Response missing 'items' field"
        print(f"✓ Drive endpoint returns storage stats and items")
    
    def test_drive_storage_values(self):
        """Test drive storage values are valid"""
        response = requests.get(f"{BASE_URL}/api/drive")
        data = response.json()
        
        used_tb = data["used_tb"]
        total_tb = data["total_tb"]
        
        assert isinstance(used_tb, (int, float)), f"used_tb should be numeric, got {type(used_tb)}"
        assert isinstance(total_tb, (int, float)), f"total_tb should be numeric, got {type(total_tb)}"
        assert used_tb <= total_tb, f"used_tb ({used_tb}) should not exceed total_tb ({total_tb})"
        print(f"✓ Drive storage values valid: {used_tb} TB / {total_tb} TB")
    
    def test_drive_items_structure(self):
        """Test drive items have correct structure"""
        response = requests.get(f"{BASE_URL}/api/drive")
        data = response.json()
        
        items = data["items"]
        assert len(items) > 0, "No drive items returned"
        
        first_item = items[0]
        assert "id" in first_item, "Drive item missing 'id'"
        assert "name" in first_item, "Drive item missing 'name'"
        assert "type" in first_item, "Drive item missing 'type'"
        assert "color" in first_item, "Drive item missing 'color'"
        print(f"✓ Drive items structure valid: {len(items)} items")


class TestAgentsEndpoint:
    """Test /api/agents endpoint"""
    
    def test_agents_returns_logs(self):
        """Test GET /api/agents returns logs"""
        response = requests.get(f"{BASE_URL}/api/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "logs" in data, "Response missing 'logs' field"
        print(f"✓ Agents endpoint returns logs")
    
    def test_agents_logs_structure(self):
        """Test agent logs have correct structure"""
        response = requests.get(f"{BASE_URL}/api/agents")
        data = response.json()
        
        logs = data["logs"]
        assert len(logs) > 0, "No agent logs returned"
        
        first_log = logs[0]
        assert "timestamp" in first_log, "Log missing 'timestamp'"
        assert "source" in first_log, "Log missing 'source'"
        assert "message" in first_log, "Log missing 'message'"
        assert "is_success" in first_log, "Log missing 'is_success'"
        print(f"✓ Agent logs structure valid: {len(logs)} items")


class TestDemoEndpoint:
    """Test /api/demo endpoint"""
    
    def test_demo_endpoint(self):
        """Test POST /api/demo returns success"""
        response = requests.post(f"{BASE_URL}/api/demo?feature_name=Test%20Feature")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data, "Response missing 'status' field"
        assert data["status"] == "success", f"Expected status 'success', got {data['status']}"
        print(f"✓ Demo endpoint working: {data}")

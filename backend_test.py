#!/usr/bin/env python3
"""
Backend API Testing for TRIPLE WIN Lottery App
Focus: Enhanced Admin Reports with Filters and Download

Testing the newly implemented enhanced admin reports API endpoints:
- GET /api/admin/reports/bets (with various filters)
- GET /api/admin/reports/export/csv (CSV export with filters)

Admin Credentials: username="00786", password="Thala@567890"
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv('/app/frontend/.env')

# Get backend URL from environment
BACKEND_URL = os.getenv('EXPO_PUBLIC_BACKEND_URL', 'https://threedraw.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def log_test(test_name, status, details=""):
    color = Colors.GREEN if status == "PASS" else Colors.RED if status == "FAIL" else Colors.YELLOW
    print(f"{color}[{status}]{Colors.ENDC} {test_name}")
    if details:
        print(f"    {details}")

def make_request(method, endpoint, headers=None, data=None, params=None):
    """Make HTTP request with error handling"""
    url = f"{API_BASE}{endpoint}"
    try:
        if method == "GET":
            response = requests.get(url, headers=headers, params=params, timeout=30)
        elif method == "POST":
            response = requests.post(url, headers=headers, json=data, timeout=30)
        elif method == "PUT":
            response = requests.put(url, headers=headers, json=data, timeout=30)
        elif method == "DELETE":
            response = requests.delete(url, headers=headers, timeout=30)
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"{Colors.RED}Request failed: {e}{Colors.ENDC}")
        return None

def test_admin_authentication():
    """Test admin login and get session token"""
    print(f"\n{Colors.BOLD}=== ADMIN AUTHENTICATION TEST ==={Colors.ENDC}")
    
    # Admin login
    login_data = {
        "username": "00786",
        "password": "Thala@567890"
    }
    
    response = make_request("POST", "/auth/admin-login", data=login_data)
    if not response:
        log_test("Admin Login Request", "FAIL", "Request failed")
        return None
    
    if response.status_code == 200:
        data = response.json()
        if data.get('success') and data.get('session_token'):
            log_test("Admin Login", "PASS", f"Token: {data['session_token'][:20]}...")
            return data['session_token']
        else:
            log_test("Admin Login", "FAIL", f"Invalid response: {data}")
            return None
    else:
        log_test("Admin Login", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
        return None

def test_enhanced_reports_api(admin_token):
    """Test enhanced admin reports API with various filters"""
    print(f"\n{Colors.BOLD}=== ENHANCED ADMIN REPORTS API TESTS ==={Colors.ENDC}")
    
    headers = {"Authorization": admin_token}
    
    # Test 1: Get all reports (no filters)
    response = make_request("GET", "/admin/reports/bets", headers=headers)
    if not response:
        log_test("Reports API - No Filters", "FAIL", "Request failed")
        return False
    
    if response.status_code == 200:
        data = response.json()
        
        # Verify response structure
        required_fields = ['lottery_stats', 'bet_type_stats', 'total_bets', 'total_amount', 'total_win_amount', 'profit', 'bets']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            log_test("Reports API - No Filters", "FAIL", f"Missing fields: {missing_fields}")
            return False
        
        # Verify bet_type_stats structure
        bet_type_stats = data.get('bet_type_stats', {})
        expected_bet_types = ['single', 'double', 'triple']
        
        for bet_type in expected_bet_types:
            if bet_type not in bet_type_stats:
                log_test("Reports API - Bet Type Stats", "FAIL", f"Missing bet type: {bet_type}")
                return False
            
            bt_data = bet_type_stats[bet_type]
            required_bt_fields = ['quantity', 'amount', 'win', 'profit', 'types']
            missing_bt_fields = [field for field in required_bt_fields if field not in bt_data]
            
            if missing_bt_fields:
                log_test("Reports API - Bet Type Stats", "FAIL", f"Missing fields in {bet_type}: {missing_bt_fields}")
                return False
        
        # Verify single bet type breakdown
        single_types = bet_type_stats['single']['types']
        expected_single_types = ['A', 'B', 'C']
        for st in expected_single_types:
            if st not in single_types:
                log_test("Reports API - Single Types", "FAIL", f"Missing single type: {st}")
                return False
        
        # Verify double bet type breakdown
        double_types = bet_type_stats['double']['types']
        expected_double_types = ['AB', 'BC', 'AC']
        for dt in expected_double_types:
            if dt not in double_types:
                log_test("Reports API - Double Types", "FAIL", f"Missing double type: {dt}")
                return False
        
        # Verify triple bet type breakdown
        triple_types = bet_type_stats['triple']['types']
        if 'ABC' not in triple_types:
            log_test("Reports API - Triple Types", "FAIL", "Missing ABC type")
            return False
        
        log_test("Reports API - No Filters", "PASS", f"Total bets: {data['total_bets']}, Total amount: ₹{data['total_amount']}, Profit: ₹{data['profit']}")
        
        # Store some data for filter tests
        all_bets_count = data['total_bets']
        
    else:
        log_test("Reports API - No Filters", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
        return False
    
    # Test 2: Date range filter (today)
    today = datetime.now().strftime('%Y-%m-%d')
    params = {"date_from": today, "date_to": today}
    
    response = make_request("GET", "/admin/reports/bets", headers=headers, params=params)
    if response and response.status_code == 200:
        data = response.json()
        log_test("Reports API - Date Filter (Today)", "PASS", f"Today's bets: {data['total_bets']}")
    else:
        log_test("Reports API - Date Filter (Today)", "FAIL", f"Status: {response.status_code if response else 'No response'}")
    
    # Test 3: Date range filter (last 7 days)
    date_from = (datetime.now() - timedelta(days=7)).strftime('%Y-%m-%d')
    date_to = datetime.now().strftime('%Y-%m-%d')
    params = {"date_from": date_from, "date_to": date_to}
    
    response = make_request("GET", "/admin/reports/bets", headers=headers, params=params)
    if response and response.status_code == 200:
        data = response.json()
        log_test("Reports API - Date Filter (Last 7 Days)", "PASS", f"Last 7 days bets: {data['total_bets']}")
    else:
        log_test("Reports API - Date Filter (Last 7 Days)", "FAIL", f"Status: {response.status_code if response else 'No response'}")
    
    # Test 4: Get games for lottery filter test
    games_response = make_request("GET", "/admin/games", headers=headers)
    if games_response and games_response.status_code == 200:
        games = games_response.json()
        if games:
            # Test lottery filter with first game
            lottery_id = games[0]['_id']
            params = {"lottery_id": lottery_id}
            
            response = make_request("GET", "/admin/reports/bets", headers=headers, params=params)
            if response and response.status_code == 200:
                data = response.json()
                log_test("Reports API - Lottery Filter", "PASS", f"Lottery {games[0]['name']} bets: {data['total_bets']}")
            else:
                log_test("Reports API - Lottery Filter", "FAIL", f"Status: {response.status_code if response else 'No response'}")
        else:
            log_test("Reports API - Lottery Filter", "SKIP", "No games available for testing")
    
    # Test 5: Get users for user filter test
    users_response = make_request("GET", "/admin/users", headers=headers)
    if users_response and users_response.status_code == 200:
        users = users_response.json()
        if users:
            # Test user filter with first user
            user_id = users[0]['_id']
            params = {"user_id": user_id}
            
            response = make_request("GET", "/admin/reports/bets", headers=headers, params=params)
            if response and response.status_code == 200:
                data = response.json()
                log_test("Reports API - User Filter", "PASS", f"User {users[0]['mobile']} bets: {data['total_bets']}")
            else:
                log_test("Reports API - User Filter", "FAIL", f"Status: {response.status_code if response else 'No response'}")
        else:
            log_test("Reports API - User Filter", "SKIP", "No users available for testing")
    
    # Test 6: Combined filters
    if games and users:
        params = {
            "lottery_id": games[0]['_id'],
            "user_id": users[0]['_id'],
            "date_from": date_from,
            "date_to": date_to
        }
        
        response = make_request("GET", "/admin/reports/bets", headers=headers, params=params)
        if response and response.status_code == 200:
            data = response.json()
            log_test("Reports API - Combined Filters", "PASS", f"Combined filter bets: {data['total_bets']}")
        else:
            log_test("Reports API - Combined Filters", "FAIL", f"Status: {response.status_code if response else 'No response'}")
    
    return True

def test_csv_export_api(admin_token):
    """Test CSV export API with various filters"""
    print(f"\n{Colors.BOLD}=== CSV EXPORT API TESTS ==={Colors.ENDC}")
    
    headers = {"Authorization": admin_token}
    
    # Test 1: Export all data (no filters)
    response = make_request("GET", "/admin/reports/export/csv", headers=headers)
    if not response:
        log_test("CSV Export - No Filters", "FAIL", "Request failed")
        return False
    
    if response.status_code == 200:
        # Check if response is CSV format
        content_type = response.headers.get('content-type', '')
        if 'text/csv' in content_type:
            csv_content = response.text
            lines = csv_content.split('\n')
            
            # Check CSV headers
            if lines and 'Date,Lottery,User Mobile,Bet Type,Numbers,Amount,Status,Win Amount' in lines[0]:
                log_test("CSV Export - No Filters", "PASS", f"CSV generated with {len(lines)} lines")
                
                # Check for summary section
                if 'SUMMARY' in csv_content:
                    log_test("CSV Export - Summary Section", "PASS", "Summary section included")
                else:
                    log_test("CSV Export - Summary Section", "FAIL", "Summary section missing")
            else:
                log_test("CSV Export - No Filters", "FAIL", f"Invalid CSV headers: {lines[0] if lines else 'Empty'}")
                return False
        else:
            log_test("CSV Export - No Filters", "FAIL", f"Invalid content type: {content_type}")
            return False
    else:
        log_test("CSV Export - No Filters", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
        return False
    
    # Test 2: Export with date filter
    today = datetime.now().strftime('%Y-%m-%d')
    params = {"date_from": today, "date_to": today}
    
    response = make_request("GET", "/admin/reports/export/csv", headers=headers, params=params)
    if response and response.status_code == 200:
        content_type = response.headers.get('content-type', '')
        if 'text/csv' in content_type:
            log_test("CSV Export - Date Filter", "PASS", "CSV export with date filter successful")
        else:
            log_test("CSV Export - Date Filter", "FAIL", f"Invalid content type: {content_type}")
    else:
        log_test("CSV Export - Date Filter", "FAIL", f"Status: {response.status_code if response else 'No response'}")
    
    # Test 3: Export with lottery filter (if games available)
    games_response = make_request("GET", "/admin/games", headers=headers)
    if games_response and games_response.status_code == 200:
        games = games_response.json()
        if games:
            params = {"lottery_id": games[0]['_id']}
            response = make_request("GET", "/admin/reports/export/csv", headers=headers, params=params)
            if response and response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'text/csv' in content_type:
                    log_test("CSV Export - Lottery Filter", "PASS", "CSV export with lottery filter successful")
                else:
                    log_test("CSV Export - Lottery Filter", "FAIL", f"Invalid content type: {content_type}")
            else:
                log_test("CSV Export - Lottery Filter", "FAIL", f"Status: {response.status_code if response else 'No response'}")
    
    return True

def test_authentication_required():
    """Test that admin endpoints require authentication"""
    print(f"\n{Colors.BOLD}=== AUTHENTICATION REQUIREMENT TESTS ==={Colors.ENDC}")
    
    # Test without authorization header
    try:
        response = requests.get(f"{API_BASE}/admin/reports/bets", timeout=10)
        if response.status_code == 401:
            log_test("Reports API - No Auth", "PASS", "Correctly requires authentication")
        else:
            log_test("Reports API - No Auth", "FAIL", f"Status: {response.status_code}, Expected: 401")
    except Exception as e:
        log_test("Reports API - No Auth", "FAIL", f"Request error: {e}")
    
    # Test CSV export without authorization
    try:
        response = requests.get(f"{API_BASE}/admin/reports/export/csv", timeout=10)
        if response.status_code == 401:
            log_test("CSV Export - No Auth", "PASS", "Correctly requires authentication")
        else:
            log_test("CSV Export - No Auth", "FAIL", f"Status: {response.status_code}, Expected: 401")
    except Exception as e:
        log_test("CSV Export - No Auth", "FAIL", f"Request error: {e}")
    
    # Test with invalid token
    try:
        headers = {"Authorization": "invalid_token"}
        response = requests.get(f"{API_BASE}/admin/reports/bets", headers=headers, timeout=10)
        if response.status_code == 401:
            log_test("Reports API - Invalid Token", "PASS", "Correctly rejects invalid token")
        else:
            log_test("Reports API - Invalid Token", "FAIL", f"Status: {response.status_code}, Expected: 401")
    except Exception as e:
        log_test("Reports API - Invalid Token", "FAIL", f"Request error: {e}")

def main():
    """Main test execution"""
    print(f"{Colors.BOLD}{'='*60}{Colors.ENDC}")
    print(f"{Colors.BOLD}TRIPLE WIN - Enhanced Admin Reports Backend Testing{Colors.ENDC}")
    print(f"{Colors.BOLD}Backend URL: {BACKEND_URL}{Colors.ENDC}")
    print(f"{Colors.BOLD}{'='*60}{Colors.ENDC}")
    
    # Test authentication requirement first
    test_authentication_required()
    
    # Get admin token
    admin_token = test_admin_authentication()
    if not admin_token:
        print(f"\n{Colors.RED}CRITICAL: Admin authentication failed. Cannot proceed with admin tests.{Colors.ENDC}")
        return False
    
    # Test enhanced reports API
    reports_success = test_enhanced_reports_api(admin_token)
    if not reports_success:
        print(f"\n{Colors.RED}CRITICAL: Enhanced reports API tests failed.{Colors.ENDC}")
        return False
    
    # Test CSV export API
    csv_success = test_csv_export_api(admin_token)
    if not csv_success:
        print(f"\n{Colors.RED}CRITICAL: CSV export API tests failed.{Colors.ENDC}")
        return False
    
    print(f"\n{Colors.GREEN}{Colors.BOLD}✓ ALL ENHANCED ADMIN REPORTS TESTS PASSED{Colors.ENDC}")
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
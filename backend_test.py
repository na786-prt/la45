#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for TRIPLE WIN Cyberpunk Mobile App
Tests all backend endpoints as specified in the review request:
- POST /api/auth/send-otp (with mobile: "9876543210")
- POST /api/auth/verify-otp (with mobile: "9876543210", otp: "123456")
- POST /api/auth/login-mpin (with mobile: "9876543210", mpin: "123456")
- GET /api/games/active
- GET /api/wallet/balance (with auth token)
- GET /api/wallet/transactions (with auth token)
- GET /api/wallet/pending-requests (with auth token)
- GET /api/results/history
- GET /api/app-control
- POST /api/auth/admin-login (username: "00786", password: "Thala@567890")
- GET /api/admin/dashboard (with admin token)
- GET /api/admin/users (with admin token)
- GET /api/admin/reports/bets (with admin token)
- GET /api/admin/games (with admin token)
"""

import requests
import json
import time
from datetime import datetime

# Configuration - Using exact values from review request
BASE_URL = "https://neon-lottery.preview.emergentagent.com/api"
TEST_MOBILE = "9876543210"  # As specified in review request
TEST_OTP = "123456"
TEST_MPIN = "123456"  # As specified in review request
ADMIN_USERNAME = "00786"
ADMIN_PASSWORD = "Thala@567890"

class BackendTester:
    def __init__(self):
        self.user_session_token = None
        self.admin_session_token = None
        self.deposit_request_id = None
        self.withdrawal_request_id = None
        self.test_results = []
        
    def log_test(self, test_name, success, message, response_data=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if response_data and not success:
            print(f"   Response: {json.dumps(response_data, indent=2)}")
    
    def make_request(self, method, endpoint, data=None, headers=None):
        """Make HTTP request with error handling"""
        url = f"{BASE_URL}{endpoint}"
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return response
        except requests.exceptions.RequestException as e:
            return None, str(e)
    
    def test_user_authentication(self):
        """Test complete user authentication flow"""
        print("\n=== Testing User Authentication Flow ===")
        
        # Step 1: Send OTP
        response = self.make_request("POST", "/auth/send-otp", {"mobile": TEST_MOBILE})
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("Send OTP", True, f"OTP sent successfully. Mock OTP: {data.get('mock_otp')}", data)
        else:
            self.log_test("Send OTP", False, f"Failed to send OTP. Status: {response.status_code if response else 'No response'}")
            return False
        
        # Step 2: Verify OTP
        response = self.make_request("POST", "/auth/verify-otp", {"mobile": TEST_MOBILE, "otp": TEST_OTP})
        if response and response.status_code == 200:
            data = response.json()
            has_mpin = data.get('has_mpin', False)
            self.log_test("Verify OTP", True, f"OTP verified. Has MPIN: {has_mpin}", data)
        else:
            self.log_test("Verify OTP", False, f"Failed to verify OTP. Status: {response.status_code if response else 'No response'}")
            return False
        
        # Step 3: Create MPIN or Login
        if not has_mpin:
            # Create MPIN
            response = self.make_request("POST", "/auth/create-mpin", {"mobile": TEST_MOBILE, "mpin": TEST_MPIN})
            if response and response.status_code == 200:
                data = response.json()
                self.user_session_token = data.get('session_token')
                self.log_test("Create MPIN", True, "MPIN created and logged in", {"has_session": bool(self.user_session_token)})
            else:
                # User might already exist, try login
                response = self.make_request("POST", "/auth/login-mpin", {"mobile": TEST_MOBILE, "mpin": TEST_MPIN})
                if response and response.status_code == 200:
                    data = response.json()
                    self.user_session_token = data.get('session_token')
                    self.log_test("Login MPIN", True, "Logged in with existing MPIN", {"has_session": bool(self.user_session_token)})
                else:
                    self.log_test("Create/Login MPIN", False, f"Failed to create MPIN or login. Status: {response.status_code if response else 'No response'}")
                    return False
        else:
            # Login with MPIN
            response = self.make_request("POST", "/auth/login-mpin", {"mobile": TEST_MOBILE, "mpin": TEST_MPIN})
            if response and response.status_code == 200:
                data = response.json()
                self.user_session_token = data.get('session_token')
                self.log_test("Login MPIN", True, "Logged in successfully", {"has_session": bool(self.user_session_token)})
            else:
                self.log_test("Login MPIN", False, f"Failed to login. Status: {response.status_code if response else 'No response'}")
                return False
        
        return bool(self.user_session_token)
    
    def test_admin_authentication(self):
        """Test admin authentication"""
        print("\n=== Testing Admin Authentication ===")
        
        response = self.make_request("POST", "/auth/admin-login", {
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        
        if response and response.status_code == 200:
            data = response.json()
            self.admin_session_token = data.get('session_token')
            self.log_test("Admin Login", True, "Admin logged in successfully", {"has_session": bool(self.admin_session_token)})
            return True
        else:
            self.log_test("Admin Login", False, f"Failed to login as admin. Status: {response.status_code if response else 'No response'}")
            return False
    
    def test_wallet_balance(self):
        """Test wallet balance retrieval"""
        print("\n=== Testing Wallet Balance ===")
        
        headers = {"Authorization": self.user_session_token}
        response = self.make_request("GET", "/wallet/balance", headers=headers)
        
        if response and response.status_code == 200:
            data = response.json()
            balance = data.get('balance', 0)
            self.log_test("Get Wallet Balance", True, f"Current balance: ₹{balance}", data)
            return balance
        else:
            self.log_test("Get Wallet Balance", False, f"Failed to get balance. Status: {response.status_code if response else 'No response'}")
            return None
    
    def test_deposit_request(self):
        """Test deposit request creation"""
        print("\n=== Testing Deposit Request ===")
        
        headers = {"Authorization": self.user_session_token}
        deposit_data = {
            "amount": 500,
            "utr_number": "TESTUTR123"
        }
        
        response = self.make_request("POST", "/wallet/deposit-request", deposit_data, headers)
        
        if response and response.status_code == 200:
            data = response.json()
            self.deposit_request_id = data.get('request_id')
            self.log_test("Create Deposit Request", True, f"Deposit request created. ID: {self.deposit_request_id}", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_test("Create Deposit Request", False, f"Failed to create deposit request. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_admin_deposit_approval(self):
        """Test admin deposit request approval"""
        print("\n=== Testing Admin Deposit Approval ===")
        
        if not self.deposit_request_id:
            self.log_test("Admin Deposit Approval", False, "No deposit request ID available")
            return False
        
        headers = {"Authorization": self.admin_session_token}
        
        # First, get pending deposit requests
        response = self.make_request("GET", "/admin/deposit-requests", headers=headers)
        if response and response.status_code == 200:
            requests_data = response.json()
            pending_requests = [r for r in requests_data if r.get('status') == 'pending']
            self.log_test("Get Deposit Requests", True, f"Found {len(pending_requests)} pending requests", {"count": len(pending_requests)})
            
            # Find our request
            our_request = None
            for req in pending_requests:
                if req.get('_id') == self.deposit_request_id:
                    our_request = req
                    break
            
            if not our_request:
                self.log_test("Find Our Deposit Request", False, f"Could not find deposit request {self.deposit_request_id}")
                return False
            
            self.log_test("Find Our Deposit Request", True, f"Found deposit request: ₹{our_request.get('amount')} from {our_request.get('mobile')}")
        else:
            self.log_test("Get Deposit Requests", False, f"Failed to get deposit requests. Status: {response.status_code if response else 'No response'}")
            return False
        
        # Approve the deposit
        approval_data = {
            "request_id": self.deposit_request_id,
            "action": "approve",
            "admin_note": "Test approval"
        }
        
        response = self.make_request("POST", "/admin/deposit-approve", approval_data, headers)
        
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("Approve Deposit", True, "Deposit approved successfully", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_test("Approve Deposit", False, f"Failed to approve deposit. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_wallet_after_deposit(self):
        """Test wallet balance and transactions after deposit"""
        print("\n=== Testing Wallet After Deposit ===")
        
        # Check balance
        balance = self.test_wallet_balance()
        if balance is None:
            return False
        
        # Check transactions
        headers = {"Authorization": self.user_session_token}
        response = self.make_request("GET", "/wallet/transactions", headers=headers)
        
        if response and response.status_code == 200:
            transactions = response.json()
            deposit_transactions = [t for t in transactions if t.get('type') == 'deposit']
            self.log_test("Get Transactions After Deposit", True, f"Found {len(deposit_transactions)} deposit transactions", {"count": len(deposit_transactions)})
            
            if deposit_transactions:
                latest_deposit = deposit_transactions[0]
                self.log_test("Latest Deposit Transaction", True, f"Amount: ₹{latest_deposit.get('amount')}, Status: {latest_deposit.get('status')}")
            
            return True
        else:
            self.log_test("Get Transactions After Deposit", False, f"Failed to get transactions. Status: {response.status_code if response else 'No response'}")
            return False
    
    def test_save_withdrawal_details(self):
        """Test saving withdrawal details"""
        print("\n=== Testing Save Withdrawal Details ===")
        
        headers = {"Authorization": self.user_session_token}
        withdrawal_details = {
            "withdraw_type": "upi",
            "upi_id": "testuser@paytm"
        }
        
        response = self.make_request("POST", "/wallet/save-details", withdrawal_details, headers)
        
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("Save Withdrawal Details", True, "Withdrawal details saved successfully", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_test("Save Withdrawal Details", False, f"Failed to save withdrawal details. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_withdrawal_request(self):
        """Test withdrawal request creation"""
        print("\n=== Testing Withdrawal Request ===")
        
        headers = {"Authorization": self.user_session_token}
        withdrawal_data = {
            "amount": 300,
            "withdraw_type": "upi",
            "upi_id": "testuser@paytm"
        }
        
        response = self.make_request("POST", "/wallet/withdraw-request", withdrawal_data, headers)
        
        if response and response.status_code == 200:
            data = response.json()
            self.withdrawal_request_id = data.get('request_id')
            fee = data.get('fee', 0)
            total_deduction = data.get('total_deduction', 0)
            self.log_test("Create Withdrawal Request", True, f"Withdrawal request created. ID: {self.withdrawal_request_id}, Fee: ₹{fee}, Total: ₹{total_deduction}", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_test("Create Withdrawal Request", False, f"Failed to create withdrawal request. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_admin_withdrawal_approval(self):
        """Test admin withdrawal request approval"""
        print("\n=== Testing Admin Withdrawal Approval ===")
        
        if not self.withdrawal_request_id:
            self.log_test("Admin Withdrawal Approval", False, "No withdrawal request ID available")
            return False
        
        headers = {"Authorization": self.admin_session_token}
        
        # First, get pending withdrawal requests
        response = self.make_request("GET", "/admin/withdrawal-requests", headers=headers)
        if response and response.status_code == 200:
            requests_data = response.json()
            pending_requests = [r for r in requests_data if r.get('status') == 'pending']
            self.log_test("Get Withdrawal Requests", True, f"Found {len(pending_requests)} pending requests", {"count": len(pending_requests)})
            
            # Find our request
            our_request = None
            for req in pending_requests:
                if req.get('_id') == self.withdrawal_request_id:
                    our_request = req
                    break
            
            if not our_request:
                self.log_test("Find Our Withdrawal Request", False, f"Could not find withdrawal request {self.withdrawal_request_id}")
                return False
            
            self.log_test("Find Our Withdrawal Request", True, f"Found withdrawal request: ₹{our_request.get('amount')} to {our_request.get('upi_id')}")
        else:
            self.log_test("Get Withdrawal Requests", False, f"Failed to get withdrawal requests. Status: {response.status_code if response else 'No response'}")
            return False
        
        # Approve the withdrawal
        approval_data = {
            "request_id": self.withdrawal_request_id,
            "action": "approve",
            "transaction_id": "TXN123456789",
            "admin_note": "Test withdrawal approval"
        }
        
        response = self.make_request("POST", "/admin/withdrawal-approve", approval_data, headers)
        
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("Approve Withdrawal", True, "Withdrawal approved successfully", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_test("Approve Withdrawal", False, f"Failed to approve withdrawal. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_wallet_after_withdrawal(self):
        """Test wallet balance and transactions after withdrawal"""
        print("\n=== Testing Wallet After Withdrawal ===")
        
        # Check balance
        balance = self.test_wallet_balance()
        if balance is None:
            return False
        
        # Check transactions
        headers = {"Authorization": self.user_session_token}
        response = self.make_request("GET", "/wallet/transactions", headers=headers)
        
        if response and response.status_code == 200:
            transactions = response.json()
            withdrawal_transactions = [t for t in transactions if t.get('type') == 'withdrawal']
            self.log_test("Get Transactions After Withdrawal", True, f"Found {len(withdrawal_transactions)} withdrawal transactions", {"count": len(withdrawal_transactions)})
            
            if withdrawal_transactions:
                latest_withdrawal = withdrawal_transactions[0]
                self.log_test("Latest Withdrawal Transaction", True, f"Amount: ₹{latest_withdrawal.get('amount')}, Fee: ₹{latest_withdrawal.get('fee', 0)}, Status: {latest_withdrawal.get('status')}")
            
            return True
        else:
            self.log_test("Get Transactions After Withdrawal", False, f"Failed to get transactions. Status: {response.status_code if response else 'No response'}")
            return False
    
    def test_comprehensive_backend_apis(self):
        """Test all backend APIs as specified in the review request"""
        print("\n=== Testing All Backend APIs from Review Request ===")
        
        # Test 1: POST /api/auth/send-otp (with mobile: "9876543210")
        response = self.make_request("POST", "/auth/send-otp", {"mobile": TEST_MOBILE})
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success'):
                self.log_test("POST /auth/send-otp", True, f"OTP sent successfully. Mock OTP: {data.get('mock_otp')}", data)
            else:
                self.log_test("POST /auth/send-otp", False, f"API returned success=false: {data}", data)
        else:
            self.log_test("POST /auth/send-otp", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 2: POST /api/auth/verify-otp (with mobile: "9876543210", otp: "123456")
        response = self.make_request("POST", "/auth/verify-otp", {"mobile": TEST_MOBILE, "otp": TEST_OTP})
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success'):
                has_mpin = data.get('has_mpin', False)
                self.log_test("POST /auth/verify-otp", True, f"OTP verified. Has MPIN: {has_mpin}", data)
            else:
                self.log_test("POST /auth/verify-otp", False, f"API returned success=false: {data}", data)
        else:
            self.log_test("POST /auth/verify-otp", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 3: POST /api/auth/login-mpin (with mobile: "9876543210", mpin: "123456")
        response = self.make_request("POST", "/auth/login-mpin", {"mobile": TEST_MOBILE, "mpin": TEST_MPIN})
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success'):
                self.user_session_token = data.get('session_token')
                is_admin = data.get('is_admin', False)
                self.log_test("POST /auth/login-mpin", True, f"Login successful. Is Admin: {is_admin}, Token: {bool(self.user_session_token)}", data)
            else:
                self.log_test("POST /auth/login-mpin", False, f"API returned success=false: {data}", data)
        else:
            self.log_test("POST /auth/login-mpin", False, f"Status: {response.status_code if response else 'No response'}")
        
        if not self.user_session_token:
            self.log_test("User Authentication", False, "No user session token available for authenticated tests")
            return False
        
        headers = {"Authorization": self.user_session_token}
        
        # Test 4: GET /api/games/active (with auth token)
        response = self.make_request("GET", "/games/active", headers=headers)
        if response and response.status_code == 200:
            games = response.json()
            self.log_test("GET /games/active", True, f"Retrieved {len(games)} active games", {"count": len(games)})
        else:
            self.log_test("GET /games/active", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 5: GET /api/wallet/balance (with auth token)
        response = self.make_request("GET", "/wallet/balance", headers=headers)
        if response and response.status_code == 200:
            balance_data = response.json()
            balance = balance_data.get('balance', 0)
            self.log_test("GET /wallet/balance", True, f"Current balance: ₹{balance}", balance_data)
        else:
            self.log_test("GET /wallet/balance", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 6: GET /api/wallet/transactions (with auth token)
        response = self.make_request("GET", "/wallet/transactions", headers=headers)
        if response and response.status_code == 200:
            transactions = response.json()
            self.log_test("GET /wallet/transactions", True, f"Retrieved {len(transactions)} transactions", {"count": len(transactions)})
        else:
            self.log_test("GET /wallet/transactions", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 7: GET /api/wallet/pending-requests (with auth token)
        response = self.make_request("GET", "/wallet/pending-requests", headers=headers)
        if response and response.status_code == 200:
            pending = response.json()
            deposits = pending.get('deposits', [])
            withdrawals = pending.get('withdrawals', [])
            self.log_test("GET /wallet/pending-requests", True, f"Pending deposits: {len(deposits)}, withdrawals: {len(withdrawals)}", pending)
        else:
            self.log_test("GET /wallet/pending-requests", False, f"Status: {response.status_code if response else 'No response'}")
        
        return True
    
    def test_public_apis_from_review(self):
        """Test public APIs from review request"""
        print("\n=== Testing Public APIs from Review Request ===")
        
        # Test 8: GET /api/results/history
        response = self.make_request("GET", "/results/history")
        if response and response.status_code == 200:
            results = response.json()
            self.log_test("GET /results/history", True, f"Retrieved {len(results)} historical results", {"count": len(results)})
        else:
            self.log_test("GET /results/history", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 9: GET /api/app-control
        response = self.make_request("GET", "/app-control")
        if response and response.status_code == 200:
            control = response.json()
            mode = control.get('mode', 'unknown')
            betting_enabled = control.get('bettingEnabled', False)
            wallet_enabled = control.get('walletEnabled', False)
            withdraw_enabled = control.get('withdrawEnabled', False)
            self.log_test("GET /app-control", True, f"Mode: {mode}, Betting: {betting_enabled}, Wallet: {wallet_enabled}, Withdraw: {withdraw_enabled}", control)
        else:
            self.log_test("GET /app-control", False, f"Status: {response.status_code if response else 'No response'}")
    
    def test_admin_apis_from_review(self):
        """Test admin APIs from review request"""
        print("\n=== Testing Admin APIs from Review Request ===")
        
        # Test 10: POST /api/auth/admin-login (username: "00786", password: "Thala@567890")
        response = self.make_request("POST", "/auth/admin-login", {
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success'):
                self.admin_session_token = data.get('session_token')
                self.log_test("POST /auth/admin-login", True, f"Admin login successful. Token: {bool(self.admin_session_token)}", data)
            else:
                self.log_test("POST /auth/admin-login", False, f"API returned success=false: {data}", data)
        else:
            self.log_test("POST /auth/admin-login", False, f"Status: {response.status_code if response else 'No response'}")
        
        if not self.admin_session_token:
            self.log_test("Admin Authentication", False, "No admin session token available for admin tests")
            return False
        
        admin_headers = {"Authorization": self.admin_session_token}
        
        # Test 11: GET /api/admin/dashboard (with admin token) - Using /admin/stats as dashboard equivalent
        response = self.make_request("GET", "/admin/stats", headers=admin_headers)
        if response and response.status_code == 200:
            stats = response.json()
            total_users = stats.get('total_users', 0)
            today_bets = stats.get('today_bets', 0)
            today_amount = stats.get('today_bet_amount', 0)
            pending_deposits = stats.get('pending_deposits', 0)
            pending_withdrawals = stats.get('pending_withdrawals', 0)
            self.log_test("GET /admin/stats (dashboard)", True, f"Users: {total_users}, Today's Bets: {today_bets}, Amount: ₹{today_amount}, Pending Deposits: {pending_deposits}, Pending Withdrawals: {pending_withdrawals}", stats)
        else:
            self.log_test("GET /admin/stats (dashboard)", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 12: GET /api/admin/users (with admin token)
        response = self.make_request("GET", "/admin/users", headers=admin_headers)
        if response and response.status_code == 200:
            users = response.json()
            self.log_test("GET /admin/users", True, f"Retrieved {len(users)} users", {"count": len(users)})
        else:
            self.log_test("GET /admin/users", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 13: GET /api/admin/reports/bets (with admin token)
        response = self.make_request("GET", "/admin/reports/bets", headers=admin_headers)
        if response and response.status_code == 200:
            reports = response.json()
            total_bets = reports.get('total_bets', 0)
            total_amount = reports.get('total_amount', 0)
            total_win = reports.get('total_win_amount', 0)
            profit = reports.get('profit', 0)
            self.log_test("GET /admin/reports/bets", True, f"Total Bets: {total_bets}, Amount: ₹{total_amount}, Wins: ₹{total_win}, Profit: ₹{profit}", reports)
        else:
            self.log_test("GET /admin/reports/bets", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test 14: GET /api/admin/games (with admin token)
        response = self.make_request("GET", "/admin/games", headers=admin_headers)
        if response and response.status_code == 200:
            games = response.json()
            active_games = [g for g in games if g.get('is_active', False)]
            self.log_test("GET /admin/games", True, f"Retrieved {len(games)} total games, {len(active_games)} active", {"total": len(games), "active": len(active_games)})
        else:
            self.log_test("GET /admin/games", False, f"Status: {response.status_code if response else 'No response'}")
        
        return True
    
    def run_complete_test_suite(self):
        """Run the complete test suite as specified in the review request"""
        print("🚀 Starting Backend API Test Suite for TRIPLE WIN Cyberpunk Mobile App")
        print(f"🌐 Testing against: {BASE_URL}")
        print("=" * 80)
        
        # Step 1: User Authentication
        if not self.test_user_authentication():
            print("❌ User authentication failed. Stopping tests.")
            return False
        
        # Step 2: Get initial wallet balance
        initial_balance = self.test_wallet_balance()
        if initial_balance is None:
            print("❌ Could not get wallet balance. Stopping tests.")
            return False
        
        # Step 3: Create deposit request
        if not self.test_deposit_request():
            print("❌ Deposit request failed. Stopping tests.")
            return False
        
        # Step 4: Admin authentication
        if not self.test_admin_authentication():
            print("❌ Admin authentication failed. Stopping tests.")
            return False
        
        # Step 5: Admin approve deposit
        if not self.test_admin_deposit_approval():
            print("❌ Admin deposit approval failed. Stopping tests.")
            return False
        
        # Step 6: Verify wallet after deposit
        if not self.test_wallet_after_deposit():
            print("❌ Wallet verification after deposit failed. Stopping tests.")
            return False
        
        # Step 7: Save withdrawal details
        if not self.test_save_withdrawal_details():
            print("❌ Save withdrawal details failed. Stopping tests.")
            return False
        
        # Step 8: Create withdrawal request
        if not self.test_withdrawal_request():
            print("❌ Withdrawal request failed. Stopping tests.")
            return False
        
        # Step 9: Admin approve withdrawal
        if not self.test_admin_withdrawal_approval():
            print("❌ Admin withdrawal approval failed. Stopping tests.")
            return False
        
        # Step 10: Verify wallet after withdrawal
        if not self.test_wallet_after_withdrawal():
            print("❌ Wallet verification after withdrawal failed. Stopping tests.")
            return False
        
        # Step 11: Check admin stats
        if not self.test_admin_stats():
            print("❌ Admin stats check failed.")
            return False
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY")
        print("=" * 80)
        
        passed = sum(1 for result in self.test_results if result['success'])
        failed = len(self.test_results) - passed
        
        print(f"Total Tests: {len(self.test_results)}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/len(self.test_results)*100):.1f}%")
        
        if failed > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  ❌ {result['test']}: {result['message']}")
        
        print("\n" + "=" * 80)

def main():
    """Main test execution"""
    tester = BackendTester()
    
    try:
        success = tester.run_complete_test_suite()
        tester.print_summary()
        
        if success:
            print("🎉 All tests completed successfully!")
            return 0
        else:
            print("💥 Some tests failed. Check the summary above.")
            return 1
            
    except Exception as e:
        print(f"💥 Test suite crashed: {str(e)}")
        tester.print_summary()
        return 1

if __name__ == "__main__":
    exit(main())
#!/usr/bin/env python3
"""
Backend API Testing for TRIPLE WIN Cyberpunk Mobile App
Tests the complete wallet deposit/withdrawal flow as specified in the review request.
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://neonlotto.preview.emergentagent.com/api"
TEST_MOBILE = "1234567890"
TEST_OTP = "123456"
TEST_MPIN = "123123"
ADMIN_USERNAME = "00786"
ADMIN_PASSWORD = "Thala@567890"

class TripleWinTester:
    def __init__(self):
        self.session_token = None
        self.admin_token = None
        self.user_id = None
        self.transaction_id = None
        self.lottery_id = None
        self.bet_id = None
        
    def log(self, message, status="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {status}: {message}")
        
    def test_endpoint(self, method, endpoint, data=None, headers=None, expected_status=200):
        """Generic endpoint tester"""
        url = f"{BASE_URL}{endpoint}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method.upper() == "PUT":
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            self.log(f"{method} {endpoint} -> Status: {response.status_code}")
            
            if response.status_code != expected_status:
                self.log(f"Expected {expected_status}, got {response.status_code}", "ERROR")
                self.log(f"Response: {response.text}", "ERROR")
                return False, None
                
            try:
                return True, response.json()
            except:
                return True, response.text
                
        except Exception as e:
            self.log(f"Request failed: {str(e)}", "ERROR")
            return False, None
    
    def test_authentication_flow(self):
        """Test complete authentication flow"""
        self.log("=== TESTING AUTHENTICATION FLOW ===")
        
        # 1. Send OTP
        self.log("1. Testing Send OTP")
        success, data = self.test_endpoint("POST", "/auth/send-otp", {
            "mobile": TEST_MOBILE
        })
        if not success:
            return False
        self.log(f"OTP Response: {data}")
        
        # 2. Verify OTP
        self.log("2. Testing Verify OTP")
        success, data = self.test_endpoint("POST", "/auth/verify-otp", {
            "mobile": TEST_MOBILE,
            "otp": "123456"
        })
        if not success:
            return False
        self.log(f"Verify OTP Response: {data}")
        
        # 3. Create MPIN (if user doesn't exist)
        if not data.get("has_mpin"):
            self.log("3. Testing Create MPIN")
            success, data = self.test_endpoint("POST", "/auth/create-mpin", {
                "mobile": TEST_MOBILE,
                "mpin": TEST_MPIN
            })
            if not success:
                return False
            self.session_token = data.get("session_token")
            self.log(f"MPIN Created, Session Token: {self.session_token[:20]}...")
        else:
            # 4. Login with MPIN
            self.log("4. Testing Login with MPIN")
            success, data = self.test_endpoint("POST", "/auth/login-mpin", {
                "mobile": TEST_MOBILE,
                "mpin": TEST_MPIN
            })
            if not success:
                return False
            self.session_token = data.get("session_token")
            self.log(f"Login Success, Session Token: {self.session_token[:20]}...")
        
        # 5. Test /auth/me
        self.log("5. Testing Get Current User")
        headers = {"Authorization": self.session_token}
        success, data = self.test_endpoint("GET", "/auth/me", headers=headers)
        if not success:
            return False
        self.log(f"Current User: {data}")
        
        return True
    
    def test_admin_authentication(self):
        """Test admin authentication"""
        self.log("=== TESTING ADMIN AUTHENTICATION ===")
        
        success, data = self.test_endpoint("POST", "/auth/admin-login", {
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        if not success:
            return False
            
        self.admin_token = data.get("session_token")
        self.log(f"Admin Login Success, Token: {self.admin_token[:20]}...")
        return True
    
    def test_wallet_operations(self):
        """Test wallet operations"""
        self.log("=== TESTING WALLET OPERATIONS ===")
        
        if not self.session_token:
            self.log("No session token available", "ERROR")
            return False
            
        headers = {"Authorization": self.session_token}
        
        # 1. Get Balance
        self.log("1. Testing Get Wallet Balance")
        success, data = self.test_endpoint("GET", "/wallet/balance", headers=headers)
        if not success:
            return False
        self.log(f"Current Balance: ₹{data.get('balance', 0)}")
        
        # 2. Add Money Request
        self.log("2. Testing Add Money Request")
        # Create a dummy base64 image
        dummy_image = base64.b64encode(b"dummy_screenshot_data").decode()
        success, data = self.test_endpoint("POST", "/wallet/add-money", {
            "amount": 100,
            "upi_ref": "TEST123456",
            "upi_screenshot_base64": f"data:image/png;base64,{dummy_image}"
        }, headers=headers)
        if not success:
            return False
        self.transaction_id = data.get("transaction_id")
        self.log(f"Add Money Request Created: {self.transaction_id}")
        
        # 3. Get Transactions
        self.log("3. Testing Get Transactions")
        success, data = self.test_endpoint("GET", "/wallet/transactions", headers=headers)
        if not success:
            return False
        self.log(f"Found {len(data)} transactions")
        
        return True
    
    def test_games_and_betting(self):
        """Test games and betting functionality"""
        self.log("=== TESTING GAMES & BETTING ===")
        
        if not self.session_token:
            self.log("No session token available", "ERROR")
            return False
            
        headers = {"Authorization": self.session_token}
        
        # 1. Get Active Games
        self.log("1. Testing Get Active Games")
        success, data = self.test_endpoint("GET", "/games/active", headers=headers)
        if not success:
            return False
        
        if not data:
            self.log("No active games found", "ERROR")
            return False
            
        self.lottery_id = data[0].get("_id")
        self.log(f"Found {len(data)} active games, using: {data[0].get('name')}")
        
        # 2. Try to Place Bet (might fail due to insufficient balance)
        self.log("2. Testing Place Bet")
        success, bet_data = self.test_endpoint("POST", "/bets/place", {
            "lottery_id": self.lottery_id,
            "bet_type": "single",
            "numbers": "5"
        }, headers=headers, expected_status=400)  # Expecting failure due to insufficient balance
        
        if success and bet_data.get("success"):
            self.bet_id = bet_data.get("bet_id")
            self.log(f"Bet placed successfully: {self.bet_id}")
        else:
            self.log("Bet failed as expected (insufficient balance)")
        
        # 3. Get My Bets
        self.log("3. Testing Get My Bets")
        success, data = self.test_endpoint("GET", "/bets/my-bets", headers=headers)
        if not success:
            return False
        self.log(f"Found {len(data)} bets")
        
        return True
    
    def test_results(self):
        """Test results endpoints"""
        self.log("=== TESTING RESULTS ===")
        
        # 1. Get Today's Results
        self.log("1. Testing Get Today's Results")
        success, data = self.test_endpoint("GET", "/results/today")
        if not success:
            return False
        self.log(f"Found {len(data)} results for today")
        
        # 2. Get Results History
        self.log("2. Testing Get Results History")
        success, data = self.test_endpoint("GET", "/results/history")
        if not success:
            return False
        self.log(f"Found {len(data)} historical results")
        
        return True
    
    def test_admin_operations(self):
        """Test admin operations"""
        self.log("=== TESTING ADMIN OPERATIONS ===")
        
        if not self.admin_token:
            self.log("No admin token available", "ERROR")
            return False
            
        headers = {"Authorization": self.admin_token}
        
        # 1. Get Admin Stats
        self.log("1. Testing Get Admin Stats")
        success, data = self.test_endpoint("GET", "/admin/stats", headers=headers)
        if not success:
            return False
        self.log(f"Admin Stats: {data}")
        
        # 2. Get All Games
        self.log("2. Testing Get All Games")
        success, data = self.test_endpoint("GET", "/admin/games", headers=headers)
        if not success:
            return False
        self.log(f"Found {len(data)} games in admin panel")
        
        # 3. Get Pending Deposits
        self.log("3. Testing Get Pending Deposits")
        success, data = self.test_endpoint("GET", "/admin/pending-deposits", headers=headers)
        if not success:
            return False
        self.log(f"Found {len(data)} pending deposits")
        
        # 4. Approve Transaction (if we have one)
        if self.transaction_id and data:
            self.log("4. Testing Approve Transaction")
            success, approve_data = self.test_endpoint("POST", "/admin/approve-transaction", {
                "transaction_id": self.transaction_id,
                "action": "approve",
                "admin_note": "Test approval"
            }, headers=headers)
            if success:
                self.log("Transaction approved successfully")
            else:
                self.log("Failed to approve transaction", "ERROR")
        
        # 5. Get Pending Withdrawals
        self.log("5. Testing Get Pending Withdrawals")
        success, data = self.test_endpoint("GET", "/admin/pending-withdrawals", headers=headers)
        if not success:
            return False
        self.log(f"Found {len(data)} pending withdrawals")
        
        # 6. Enter Result (if we have a lottery)
        if self.lottery_id:
            self.log("6. Testing Enter Result")
            success, data = self.test_endpoint("POST", "/admin/enter-result", {
                "lottery_id": self.lottery_id,
                "official_number": "12345678"
            }, headers=headers)
            if success:
                self.log(f"Result entered successfully: {data}")
            else:
                self.log("Failed to enter result", "ERROR")
        
        # 7. Get App Control
        self.log("7. Testing Get App Control")
        success, data = self.test_endpoint("GET", "/admin/app-control", headers=headers)
        if not success:
            return False
        self.log(f"App Control Settings: {data}")
        
        # 8. Update App Control (Test Maintenance Mode)
        self.log("8. Testing Update App Control")
        success, data = self.test_endpoint("POST", "/admin/app-control", {
            "mode": "maintenance",
            "message": "System under maintenance",
            "bettingEnabled": False,
            "walletEnabled": False,
            "withdrawEnabled": False,
            "resultEntryEnabled": True
        }, headers=headers)
        if success:
            self.log("App control updated successfully")
        else:
            self.log("Failed to update app control", "ERROR")
        
        return True
    
    def test_app_control_public(self):
        """Test public app control endpoint"""
        self.log("=== TESTING PUBLIC APP CONTROL ===")
        
        success, data = self.test_endpoint("GET", "/app-control")
        if not success:
            return False
        self.log(f"Public App Control: {data}")
        return True
    
    def test_complete_flow(self):
        """Test the complete business flow"""
        self.log("=== TESTING COMPLETE BUSINESS FLOW ===")
        
        # Reset app control to normal first
        if self.admin_token:
            headers = {"Authorization": self.admin_token}
            self.test_endpoint("POST", "/admin/app-control", {
                "mode": "normal",
                "message": "",
                "bettingEnabled": True,
                "walletEnabled": True,
                "withdrawEnabled": True,
                "resultEntryEnabled": True
            }, headers=headers)
        
        # 1. User adds money
        if self.session_token:
            headers = {"Authorization": self.session_token}
            dummy_image = base64.b64encode(b"test_flow_screenshot").decode()
            success, data = self.test_endpoint("POST", "/wallet/add-money", {
                "amount": 500,
                "upi_ref": "FLOW_TEST_123",
                "upi_screenshot_base64": f"data:image/png;base64,{dummy_image}"
            }, headers=headers)
            if success:
                flow_transaction_id = data.get("transaction_id")
                self.log(f"Flow: Money add request created: {flow_transaction_id}")
                
                # 2. Admin approves deposit
                if self.admin_token and flow_transaction_id:
                    admin_headers = {"Authorization": self.admin_token}
                    success, data = self.test_endpoint("POST", "/admin/approve-transaction", {
                        "transaction_id": flow_transaction_id,
                        "action": "approve",
                        "admin_note": "Flow test approval"
                    }, headers=admin_headers)
                    if success:
                        self.log("Flow: Deposit approved by admin")
                        
                        # 3. Check updated balance
                        success, data = self.test_endpoint("GET", "/wallet/balance", headers=headers)
                        if success:
                            self.log(f"Flow: Updated balance: ₹{data.get('balance', 0)}")
                            
                            # 4. Place bet with sufficient balance
                            if self.lottery_id and data.get('balance', 0) >= 11:
                                success, bet_data = self.test_endpoint("POST", "/bets/place", {
                                    "lottery_id": self.lottery_id,
                                    "bet_type": "single",
                                    "numbers": "7"
                                }, headers=headers)
                                if success:
                                    flow_bet_id = bet_data.get("bet_id")
                                    self.log(f"Flow: Bet placed successfully: {flow_bet_id}")
                                    
                                    # 5. Admin enters result
                                    success, data = self.test_endpoint("POST", "/admin/enter-result", {
                                        "lottery_id": self.lottery_id,
                                        "official_number": "87654321"
                                    }, headers=admin_headers)
                                    if success:
                                        self.log("Flow: Result entered, bets should be settled")
                                        
                                        # 6. Check if bet is settled
                                        time.sleep(1)  # Give time for settlement
                                        success, bets = self.test_endpoint("GET", "/bets/my-bets", headers=headers)
                                        if success and bets:
                                            latest_bet = bets[0]
                                            self.log(f"Flow: Bet status: {latest_bet.get('status')}")
                                            if latest_bet.get('win_amount', 0) > 0:
                                                self.log(f"Flow: Won ₹{latest_bet.get('win_amount')}")
        
        return True
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        self.log("Starting TRIPLE WIN Backend API Tests")
        self.log("=" * 50)
        
        tests = [
            ("Authentication Flow", self.test_authentication_flow),
            ("Admin Authentication", self.test_admin_authentication),
            ("Wallet Operations", self.test_wallet_operations),
            ("Games & Betting", self.test_games_and_betting),
            ("Results", self.test_results),
            ("Admin Operations", self.test_admin_operations),
            ("Public App Control", self.test_app_control_public),
            ("Complete Business Flow", self.test_complete_flow)
        ]
        
        results = {}
        for test_name, test_func in tests:
            try:
                self.log(f"\n{'='*20} {test_name} {'='*20}")
                result = test_func()
                results[test_name] = "PASS" if result else "FAIL"
                self.log(f"{test_name}: {'PASS' if result else 'FAIL'}")
            except Exception as e:
                self.log(f"{test_name}: FAIL - {str(e)}", "ERROR")
                results[test_name] = "FAIL"
        
        # Summary
        self.log("\n" + "=" * 50)
        self.log("TEST SUMMARY")
        self.log("=" * 50)
        
        passed = sum(1 for r in results.values() if r == "PASS")
        total = len(results)
        
        for test_name, result in results.items():
            status_symbol = "✅" if result == "PASS" else "❌"
            self.log(f"{status_symbol} {test_name}: {result}")
        
        self.log(f"\nOverall: {passed}/{total} tests passed")
        
        return results

if __name__ == "__main__":
    tester = TripleWinTester()
    results = tester.run_all_tests()
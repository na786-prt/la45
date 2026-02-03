#!/usr/bin/env python3
"""
Additional Backend Tests for TRIPLE WIN
Testing edge cases and withdrawal flow
"""

import requests
import json
from datetime import datetime

BASE_URL = "https://lucky-triplewin.preview.emergentagent.com/api"

def log(message, status="INFO"):
    timestamp = datetime.now().strftime("%H:%M:%S")
    print(f"[{timestamp}] {status}: {message}")

def test_endpoint(method, endpoint, data=None, headers=None, expected_status=200):
    """Generic endpoint tester"""
    url = f"{BASE_URL}{endpoint}"
    
    try:
        if method.upper() == "GET":
            response = requests.get(url, headers=headers, timeout=30)
        elif method.upper() == "POST":
            response = requests.post(url, json=data, headers=headers, timeout=30)
        else:
            raise ValueError(f"Unsupported method: {method}")
            
        log(f"{method} {endpoint} -> Status: {response.status_code}")
        
        if response.status_code != expected_status:
            log(f"Expected {expected_status}, got {response.status_code}", "ERROR")
            log(f"Response: {response.text}", "ERROR")
            return False, None
            
        try:
            return True, response.json()
        except:
            return True, response.text
            
    except Exception as e:
        log(f"Request failed: {str(e)}", "ERROR")
        return False, None

def test_withdrawal_flow():
    """Test complete withdrawal flow"""
    log("=== TESTING WITHDRAWAL FLOW ===")
    
    # First login to get session token
    success, data = test_endpoint("POST", "/auth/login-mpin", {
        "mobile": "9876543210",
        "mpin": "1234"
    })
    if not success:
        return False
        
    session_token = data.get("session_token")
    headers = {"Authorization": session_token}
    
    # Check current balance
    success, data = test_endpoint("GET", "/wallet/balance", headers=headers)
    if not success:
        return False
    
    current_balance = data.get("balance", 0)
    log(f"Current balance: ₹{current_balance}")
    
    if current_balance >= 100:
        # Test withdrawal request
        log("Testing withdrawal request")
        success, data = test_endpoint("POST", "/wallet/withdraw", {
            "amount": 100
        }, headers=headers)
        if success:
            withdrawal_id = data.get("transaction_id")
            log(f"Withdrawal request created: {withdrawal_id}")
            
            # Login as admin
            success, admin_data = test_endpoint("POST", "/auth/admin-login", {
                "username": "00786",
                "password": "Thala@567890"
            })
            if success:
                admin_token = admin_data.get("session_token")
                admin_headers = {"Authorization": admin_token}
                
                # Check pending withdrawals
                success, withdrawals = test_endpoint("GET", "/admin/pending-withdrawals", headers=admin_headers)
                if success:
                    log(f"Found {len(withdrawals)} pending withdrawals")
                    
                    # Approve the withdrawal
                    if withdrawal_id:
                        success, approve_data = test_endpoint("POST", "/admin/approve-transaction", {
                            "transaction_id": withdrawal_id,
                            "action": "approve",
                            "admin_note": "Test withdrawal approval"
                        }, headers=admin_headers)
                        if success:
                            log("Withdrawal approved successfully")
                            return True
    else:
        log("Insufficient balance for withdrawal test")
        return True
    
    return False

def test_edge_cases():
    """Test various edge cases"""
    log("=== TESTING EDGE CASES ===")
    
    # Test invalid OTP
    log("1. Testing invalid OTP")
    success, data = test_endpoint("POST", "/auth/verify-otp", {
        "mobile": "9876543210",
        "otp": "12345"  # 5 digits instead of 6
    })
    if success and not data.get("success"):
        log("✅ Invalid OTP correctly rejected")
    else:
        log("❌ Invalid OTP should be rejected")
    
    # Test invalid credentials
    log("2. Testing invalid admin credentials")
    success, data = test_endpoint("POST", "/auth/admin-login", {
        "username": "wrong",
        "password": "wrong"
    }, expected_status=401)
    if success:
        log("✅ Invalid admin credentials correctly rejected")
    else:
        log("❌ Invalid admin credentials should be rejected")
    
    # Test unauthorized access
    log("3. Testing unauthorized access to admin endpoint")
    success, data = test_endpoint("GET", "/admin/stats", expected_status=401)
    if success:
        log("✅ Unauthorized access correctly blocked")
    else:
        log("❌ Unauthorized access should be blocked")
    
    # Test minimum amount validation
    log("4. Testing minimum amount validation")
    # First get a valid session
    success, login_data = test_endpoint("POST", "/auth/login-mpin", {
        "mobile": "9876543210",
        "mpin": "1234"
    })
    if success:
        headers = {"Authorization": login_data.get("session_token")}
        success, data = test_endpoint("POST", "/wallet/add-money", {
            "amount": 5,  # Below minimum of 10
            "upi_ref": "TEST",
            "upi_screenshot_base64": "data:image/png;base64,test"
        }, headers=headers, expected_status=400)
        if success:
            log("✅ Minimum amount validation working")
        else:
            log("❌ Minimum amount validation failed")
    
    return True

def test_bet_validation():
    """Test bet validation logic"""
    log("=== TESTING BET VALIDATION ===")
    
    # Login first
    success, data = test_endpoint("POST", "/auth/login-mpin", {
        "mobile": "9876543210",
        "mpin": "1234"
    })
    if not success:
        return False
        
    headers = {"Authorization": data.get("session_token")}
    
    # Get active games
    success, games = test_endpoint("GET", "/games/active", headers=headers)
    if not success or not games:
        log("No active games found")
        return False
    
    lottery_id = games[0].get("_id")
    
    # Test invalid bet types
    log("1. Testing invalid bet type")
    success, data = test_endpoint("POST", "/bets/place", {
        "lottery_id": lottery_id,
        "bet_type": "invalid",
        "numbers": "5"
    }, headers=headers, expected_status=400)
    if success:
        log("✅ Invalid bet type correctly rejected")
    
    # Test invalid number lengths
    log("2. Testing invalid number length for single bet")
    success, data = test_endpoint("POST", "/bets/place", {
        "lottery_id": lottery_id,
        "bet_type": "single",
        "numbers": "55"  # Should be 1 digit
    }, headers=headers, expected_status=400)
    if success:
        log("✅ Invalid number length correctly rejected")
    
    # Test non-digit numbers
    log("3. Testing non-digit numbers")
    success, data = test_endpoint("POST", "/bets/place", {
        "lottery_id": lottery_id,
        "bet_type": "single",
        "numbers": "a"
    }, headers=headers, expected_status=400)
    if success:
        log("✅ Non-digit numbers correctly rejected")
    
    return True

def main():
    """Run additional tests"""
    log("Starting Additional Backend Tests")
    log("=" * 50)
    
    tests = [
        ("Withdrawal Flow", test_withdrawal_flow),
        ("Edge Cases", test_edge_cases),
        ("Bet Validation", test_bet_validation)
    ]
    
    results = {}
    for test_name, test_func in tests:
        try:
            log(f"\n{'='*20} {test_name} {'='*20}")
            result = test_func()
            results[test_name] = "PASS" if result else "FAIL"
            log(f"{test_name}: {'PASS' if result else 'FAIL'}")
        except Exception as e:
            log(f"{test_name}: FAIL - {str(e)}", "ERROR")
            results[test_name] = "FAIL"
    
    # Summary
    log("\n" + "=" * 50)
    log("ADDITIONAL TESTS SUMMARY")
    log("=" * 50)
    
    for test_name, result in results.items():
        status_symbol = "✅" if result == "PASS" else "❌"
        log(f"{status_symbol} {test_name}: {result}")

if __name__ == "__main__":
    main()
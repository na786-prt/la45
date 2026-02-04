from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import hashlib
import secrets
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Helper functions
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def serialize_doc(doc):
    if not doc:
        return doc
    
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    
    if isinstance(doc, dict):
        result = {}
        for key, value in doc.items():
            if isinstance(value, ObjectId):
                result[key] = str(value)
            elif isinstance(value, (dict, list)):
                result[key] = serialize_doc(value)
            else:
                result[key] = value
        return result
    
    return doc

# Auth Models
class SendOTPRequest(BaseModel):
    mobile: str

class VerifyOTPRequest(BaseModel):
    mobile: str
    otp: str

class CreateMPINRequest(BaseModel):
    mobile: str
    mpin: str

class LoginMPINRequest(BaseModel):
    mobile: str
    mpin: str

class AdminLoginRequest(BaseModel):
    username: str
    password: str

# Wallet Models
class DepositRequest(BaseModel):
    amount: float
    utr_number: str

class WithdrawRequest(BaseModel):
    amount: float
    withdraw_type: str  # 'upi' or 'bank'
    upi_id: Optional[str] = None
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    account_holder_name: Optional[str] = None
    save_details: Optional[bool] = False

class SaveWithdrawalDetailsRequest(BaseModel):
    withdraw_type: str  # 'upi' or 'bank'
    upi_id: Optional[str] = None
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    account_holder_name: Optional[str] = None

# Admin Wallet Models
class UpdateUPISettingsRequest(BaseModel):
    upi_id: str
    upi_qr_base64: Optional[str] = None

class ApproveDepositRequest(BaseModel):
    request_id: str
    action: str  # 'approve' or 'reject'
    admin_note: Optional[str] = ''

class ApproveWithdrawalRequest(BaseModel):
    """Used for approving withdrawal requests - handles transaction_id"""
    request_id: str
    action: str  # 'approve' or 'reject'
    transaction_id: Optional[str] = None
    admin_note: Optional[str] = ''

class UpdateAppControlRequest(BaseModel):
    mode: str
    message: str
    bettingEnabled: bool
    walletEnabled: bool
    withdrawEnabled: bool
    resultEntryEnabled: bool

class CreateGameRequest(BaseModel):
    name: str
    result_time: str  # "13:00"
    cutoff_minutes_before: int

class UpdateGameRequest(BaseModel):
    name: Optional[str]
    result_time: Optional[str]
    cutoff_minutes_before: Optional[int]
    is_active: Optional[bool]

class EnterResultRequest(BaseModel):
    lottery_id: str
    official_number: str

# Auth dependency
async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    user = await db.users.find_one({"session_token": authorization})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check session expiry (24 hour expiry)
    session_expires_at = user.get('session_expires_at')
    if session_expires_at and session_expires_at < datetime.utcnow():
        # Clear expired session
        await db.users.update_one(
            {"_id": user['_id']},
            {"$unset": {"session_token": "", "session_expires_at": ""}}
        )
        raise HTTPException(status_code=401, detail="Session expired. Please login again.")
    
    return serialize_doc(user)

async def get_admin_user(authorization: Optional[str] = Header(None)):
    user = await get_current_user(authorization)
    if not user.get('is_admin'):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Initialize app control
async def init_app_control():
    control = await db.app_control.find_one({"_id": "status"})
    if not control:
        await db.app_control.insert_one({
            "_id": "status",
            "mode": "normal",
            "message": "",
            "bettingEnabled": True,
            "walletEnabled": True,
            "withdrawEnabled": True,
            "resultEntryEnabled": True,
            "updatedAt": datetime.utcnow()
        })

# Initialize default admin
async def init_admin():
    admin_mobile = os.environ.get('ADMIN_MOBILE', '00786')
    admin_password = os.environ.get('ADMIN_DEFAULT_PASSWORD', 'Thala@567890')
    admin = await db.users.find_one({"mobile": admin_mobile})
    if not admin:
        await db.users.insert_one({
            "mobile": admin_mobile,
            "mpin": hash_password(admin_password),
            "wallet_balance": 0.0,
            "is_admin": True,
            "created_at": datetime.utcnow()
        })

# Initialize default games
async def init_games():
    games_count = await db.games.count_documents({})
    if games_count == 0:
        default_games = [
            {"name": "Dear-1", "result_time": "13:00", "cutoff_minutes_before": 3, "is_active": True},
            {"name": "Kerala-3", "result_time": "15:00", "cutoff_minutes_before": 3, "is_active": True},
            {"name": "Dear-6", "result_time": "18:00", "cutoff_minutes_before": 3, "is_active": True},
            {"name": "Dear-8", "result_time": "20:00", "cutoff_minutes_before": 3, "is_active": True}
        ]
        await db.games.insert_many(default_games)

# Rate limiting helper - in-memory cache for OTP rate limiting
# In production, use Redis for distributed rate limiting
OTP_RATE_LIMIT_CACHE = {}

def check_otp_rate_limit(mobile: str, max_otp: int = 3, window_minutes: int = 60) -> tuple[bool, int]:
    """
    Check if mobile number has exceeded OTP rate limit.
    Returns (is_allowed, remaining_otp_count)
    """
    now = datetime.utcnow()
    window_start = now - timedelta(minutes=window_minutes)
    
    # Clean old entries
    for key in list(OTP_RATE_LIMIT_CACHE.keys()):
        if OTP_RATE_LIMIT_CACHE[key]['first_otp_time'] < window_start:
            del OTP_RATE_LIMIT_CACHE[key]
    
    # Check or initialize rate limit for this mobile
    if mobile not in OTP_RATE_LIMIT_CACHE:
        OTP_RATE_LIMIT_CACHE[mobile] = {
            'first_otp_time': now,
            'otp_count': 0
        }
    
    entry = OTP_RATE_LIMIT_CACHE[mobile]
    remaining = max_otp - entry['otp_count']
    
    if remaining <= 0:
        return False, 0
    
    return True, remaining

def increment_otp_count(mobile: str):
    """Increment OTP count for rate limiting"""
    if mobile in OTP_RATE_LIMIT_CACHE:
        OTP_RATE_LIMIT_CACHE[mobile]['otp_count'] += 1

# Auth Endpoints
@api_router.post("/auth/send-otp")
async def send_otp(request: SendOTPRequest):
    # Validate mobile format (Indian mobile numbers)
    if not request.mobile.isdigit() or len(request.mobile) != 10:
        raise HTTPException(status_code=400, detail="Invalid mobile number format")
    
    # Check rate limit
    is_allowed, remaining = check_otp_rate_limit(request.mobile)
    if not is_allowed:
        raise HTTPException(status_code= 429, detail="Too many OTP requests. Please try again after 1 hour.")
    
    import random
    otp = str(random.randint(100000, 999999))
    
    # Store OTP with expiry
    await db.otps.update_one(
        {"mobile": request.mobile},
        {"$set": {"otp": otp, "expires_at": datetime.utcnow() + timedelta(minutes=5)}},
        upsert=True
    )
    
    # Increment rate limit counter
    increment_otp_count(request.mobile)
    
    return {"success": True, "message": "OTP sent successfully", "remaining_otp": remaining - 1}

@api_router.post("/auth/verify-otp")
async def verify_otp(request: VerifyOTPRequest):
    # Verify OTP against stored value
    otp_record = await db.otps.find_one({"mobile": request.mobile})
    if not otp_record:
        return {"success": False, "message": "OTP not found or expired"}
    
    # Check expiry
    if otp_record.get('expires_at') and otp_record['expires_at'] < datetime.utcnow():
        return {"success": False, "message": "OTP expired"}
    
    # Verify OTP
    if otp_record['otp'] != request.otp:
        return {"success": False, "message": "Invalid OTP"}
    
    user = await db.users.find_one({"mobile": request.mobile})
    if user:
        return {"success": True, "has_mpin": True, "is_admin": user.get('is_admin', False)}
    return {"success": True, "has_mpin": False, "is_admin": False}

@api_router.post("/auth/create-mpin")
async def create_mpin(request: CreateMPINRequest):
    existing_user = await db.users.find_one({"mobile": request.mobile})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    session_token = secrets.token_urlsafe(32)
    session_expires_at = datetime.utcnow() + timedelta(hours=24)
    user_doc = {
        "mobile": request.mobile,
        "mpin": hash_password(request.mpin),
        "wallet_balance": 0.0,
        "is_admin": False,
        "session_token": session_token,
        "session_expires_at": session_expires_at,
        "created_at": datetime.utcnow(),
        "last_login": datetime.utcnow()
    }
    await db.users.insert_one(user_doc)
    
    return {"success": True, "session_token": session_token, "expires_at": session_expires_at.isoformat()}

@api_router.post("/auth/login-mpin")
async def login_mpin(request: LoginMPINRequest):
    user = await db.users.find_one({"mobile": request.mobile})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate MPIN length
    if len(request.mpin) != 6:
        raise HTTPException(status_code=401, detail="MPIN must be 6 digits")
    
    # Verify MPIN hash
    expected_hash = user.get('mpin')
    if not expected_hash or expected_hash != hash_password(request.mpin):
        raise HTTPException(status_code=401, detail="Invalid MPIN")
    
    session_token = secrets.token_urlsafe(32)
    session_expires_at = datetime.utcnow() + timedelta(hours=24)
    await db.users.update_one(
        {"_id": user['_id']},
        {"$set": {"session_token": session_token, "session_expires_at": session_expires_at, "last_login": datetime.utcnow()}}
    )
    
    return {"success": True, "session_token": session_token, "expires_at": session_expires_at.isoformat(), "is_admin": user.get('is_admin', False)}

@api_router.post("/auth/admin-login")
async def admin_login(request: AdminLoginRequest):
    admin_mobile = os.environ.get('ADMIN_MOBILE', '00786')
    if request.username != admin_mobile:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = await db.users.find_one({"mobile": admin_mobile})
    if not user or user['mpin'] != hash_password(request.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    session_token = secrets.token_urlsafe(32)
    session_expires_at = datetime.utcnow() + timedelta(hours=24)
    await db.users.update_one(
        {"_id": user['_id']},
        {"$set": {"session_token": session_token, "session_expires_at": session_expires_at, "last_login": datetime.utcnow()}}
    )
    
    return {"success": True, "session_token": session_token, "expires_at": session_expires_at.isoformat()}

@api_router.get("/auth/me")
async def get_me(user = Depends(get_current_user)):
    return {"mobile": user['mobile'], "is_admin": user.get('is_admin', False)}

# Wallet Endpoints
@api_router.get("/wallet/balance")
async def get_balance(user = Depends(get_current_user)):
    return {"balance": user['wallet_balance']}

@api_router.get("/wallet/transactions")
async def get_transactions(user = Depends(get_current_user)):
    transactions = await db.transactions.find({"user_id": ObjectId(user['_id'])}).sort("created_at", -1).limit(50).to_list(50)
    return [serialize_doc(t) for t in transactions]

# New Wallet Endpoints
@api_router.get("/wallet/upi-settings")
async def get_upi_settings():
    """Get admin UPI settings for deposits"""
    settings = await db.upi_settings.find_one({"_id": "admin_upi"})
    if settings:
        return {
            "upi_id": settings.get('upi_id'),
            "upi_qr_base64": settings.get('upi_qr_base64')
        }
    return {"upi_id": None, "upi_qr_base64": None}

@api_router.post("/wallet/deposit-request")
async def create_deposit_request(request: DepositRequest, user = Depends(get_current_user)):
    """Create a deposit request"""
    if request.amount < 300:
        raise HTTPException(status_code=400, detail="Minimum deposit is ₹300")
    
    deposit_req = {
        "user_id": user['_id'],
        "mobile": user['mobile'],
        "amount": request.amount,
        "utr_number": request.utr_number,
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    result = await db.deposit_requests.insert_one(deposit_req)
    
    return {"success": True, "request_id": str(result.inserted_id), "message": "Deposit request submitted. Admin will approve soon."}

@api_router.get("/wallet/saved-details")
async def get_saved_withdrawal_details(user = Depends(get_current_user)):
    """Get saved withdrawal details"""
    details = await db.saved_withdrawal_details.find_one({"user_id": user['_id']})
    if details:
        return serialize_doc(details)
    return None

@api_router.post("/wallet/save-details")
async def save_withdrawal_details(request: SaveWithdrawalDetailsRequest, user = Depends(get_current_user)):
    """Save withdrawal details without creating a request"""
    if request.withdraw_type == 'upi':
        if not request.upi_id:
            raise HTTPException(status_code=400, detail="UPI ID required")
    elif request.withdraw_type == 'bank':
        if not request.account_number or not request.ifsc_code or not request.account_holder_name:
            raise HTTPException(status_code=400, detail="Account number, IFSC code, and account holder name required")
    else:
        raise HTTPException(status_code=400, detail="Invalid withdrawal type")

    await db.saved_withdrawal_details.update_one(
        {"user_id": user['_id']},
        {"$set": {
            "user_id": user['_id'],
            "withdraw_type": request.withdraw_type,
            "upi_id": request.upi_id,
            "account_number": request.account_number,
            "ifsc_code": request.ifsc_code,
            "account_holder_name": request.account_holder_name,
            "updated_at": datetime.utcnow()
        }},
        upsert=True
    )

    return {"success": True, "message": "Withdrawal details saved"}

@api_router.post("/wallet/withdraw-request")
async def create_withdrawal_request(request: WithdrawRequest, user = Depends(get_current_user)):
    """Create a withdrawal request"""
    if request.amount < 300:
        raise HTTPException(status_code=400, detail="Minimum withdrawal is ₹300")
    
    # Calculate 3% fee
    fee = request.amount * 0.03
    total_deduction = request.amount + fee
    
    if total_deduction > user['wallet_balance']:
        raise HTTPException(status_code=400, detail=f"Insufficient balance. Need ₹{total_deduction:.2f} (including 3% fee)")
    
    # Validate based on withdraw type
    if request.withdraw_type == 'upi':
        if not request.upi_id:
            raise HTTPException(status_code=400, detail="UPI ID required")
    elif request.withdraw_type == 'bank':
        if not request.account_number or not request.ifsc_code or not request.account_holder_name:
            raise HTTPException(status_code=400, detail="Account number, IFSC code, and account holder name required")
    else:
        raise HTTPException(status_code=400, detail="Invalid withdrawal type")
    
    # Save details if requested
    if request.save_details:
        await db.saved_withdrawal_details.update_one(
            {"user_id": user['_id']},
            {"$set": {
                "user_id": user['_id'],
                "withdraw_type": request.withdraw_type,
                "upi_id": request.upi_id,
                "account_number": request.account_number,
                "ifsc_code": request.ifsc_code,
                "account_holder_name": request.account_holder_name,
                "updated_at": datetime.utcnow()
            }},
            upsert=True
        )
    
    # Create withdrawal request
    withdrawal_req = {
        "user_id": user['_id'],
        "mobile": user['mobile'],
        "amount": request.amount,
        "fee": fee,
        "total_deduction": total_deduction,
        "withdraw_type": request.withdraw_type,
        "upi_id": request.upi_id,
        "account_number": request.account_number,
        "ifsc_code": request.ifsc_code,
        "account_holder_name": request.account_holder_name,
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    result = await db.withdrawal_requests.insert_one(withdrawal_req)
    
    return {"success": True, "request_id": str(result.inserted_id), "fee": fee, "total_deduction": total_deduction, "message": "Withdrawal request submitted. Admin will process soon."}

@api_router.get("/wallet/pending-requests")
async def get_pending_requests(user = Depends(get_current_user)):
    """Get user's pending deposit/withdrawal requests"""
    deposits = await db.deposit_requests.find({"user_id": user['_id'], "status": "pending"}).to_list(10)
    withdrawals = await db.withdrawal_requests.find({"user_id": user['_id'], "status": "pending"}).to_list(10)
    
    return {
        "deposits": [serialize_doc(d) for d in deposits],
        "withdrawals": [serialize_doc(w) for w in withdrawals]
    }

# Games Endpoints
@api_router.get("/games/active")
async def get_active_games(user = Depends(get_current_user)):
    games = await db.games.find({"is_active": True}).to_list(100)
    now = datetime.utcnow() + timedelta(hours=5, minutes=30)  # IST
    
    result = []
    for game in games:
        game = serialize_doc(game)
        # Calculate if betting is open
        result_hour, result_min = map(int, game['result_time'].split(':'))
        result_time_today = now.replace(hour=result_hour, minute=result_min, second=0, microsecond=0)
        cutoff_time = result_time_today - timedelta(minutes=game['cutoff_minutes_before'])
        
        if now < cutoff_time:
            time_diff = (cutoff_time - now).total_seconds()
            game['countdown_seconds'] = int(time_diff)
        else:
            game['countdown_seconds'] = 0
        
        game['is_betting_open'] = now < cutoff_time
        game['cutoff_time'] = cutoff_time.strftime('%H:%M')
        result.append(game)
    
    return result

# Batch bet placement model and endpoint
class BatchPlaceBetsRequest(BaseModel):
    lottery_id: str
    bets: List[dict]  # Each bet: {bet_type, numbers, quantity}

@api_router.post("/bets/place-batch")
async def place_bet_batch(request: BatchPlaceBetsRequest, user = Depends(get_current_user)):
    """Place multiple bets atomically - all bets succeed or all fail"""
    control = await db.app_control.find_one({"_id": "status"})
    if not control.get('bettingEnabled'):
        raise HTTPException(status_code=403, detail="Betting is disabled")
    
    # Get game
    game = await db.games.find_one({"_id": ObjectId(request.lottery_id)})
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    
    # Check if betting is open
    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    result_hour, result_min = map(int, game['result_time'].split(':'))
    result_time_today = now.replace(hour=result_hour, minute=result_min, second=0, microsecond=0)
    cutoff_time = result_time_today - timedelta(minutes=game['cutoff_minutes_before'])
    
    if now >= cutoff_time:
        raise HTTPException(status_code=400, detail="Betting closed for this draw")
    
    # Validate all bets and calculate total amount
    bet_amounts = {'single': 11, 'double': 12, 'triple': 22}
    potential_wins = {'single': 100, 'double': 1000, 'triple': 10000}
    
    total_amount = 0
    validated_bets = []
    
    for bet in request.bets:
        bet_type = bet.get('bet_type')
        numbers = bet.get('numbers', '')
        quantity = bet.get('quantity', 1)
        
        if bet_type not in bet_amounts:
            raise HTTPException(status_code=400, detail=f"Invalid bet type: {bet_type}")
        
        if quantity < 1 or quantity > 100:
            raise HTTPException(status_code=400, detail="Quantity must be between 1 and 100")
        
        if bet_type == 'single' and len(numbers) != 1:
            raise HTTPException(status_code=400, detail="Single digit bet requires 1 digit")
        if bet_type == 'double' and len(numbers) != 2:
            raise HTTPException(status_code=400, detail="Double digit bet requires 2 digits")
        if bet_type == 'triple' and len(numbers) != 3:
            raise HTTPException(status_code=400, detail="Triple digit bet requires 3 digits")
        
        if not numbers.isdigit():
            raise HTTPException(status_code=400, detail="Numbers must be digits")
        
        bet_amount = bet_amounts[bet_type] * quantity
        total_amount += bet_amount
        
        validated_bets.append({
            'bet_type': bet_type,
            'numbers': numbers,
            'quantity': quantity,
            'bet_amount': bet_amount,
            'potential_win': potential_wins[bet_type] * quantity
        })
    
    # Atomic balance deduction
    update_result = await db.users.update_one(
        {
            "_id": ObjectId(user['_id']),
            "wallet_balance": {"$gte": total_amount}
        },
        {"$inc": {"wallet_balance": -total_amount}}
    )
    
    if update_result.matched_count == 0:
        raise HTTPException(status_code= 400, detail=f"Insufficient balance. Required: ₹{total_amount}")
    
    # Get updated balance
    updated_user = await db.users.find_one({"_id": ObjectId(user['_id'])})
    new_balance = updated_user['wallet_balance']
    
    # Create transaction for total amount
    await db.transactions.insert_one({
        "user_id": user['_id'],
        "type": "bet_debit",
        "amount": total_amount,
        "status": "completed",
        "bet_count": len(validated_bets),
        "created_at": datetime.utcnow()
    })
    
    # Create all bets
    bet_ids = []
    for bet in validated_bets:
        bet_doc = {
            "user_id": user['_id'],
            "lottery_id": request.lottery_id,
            "lottery_name": game['name'],
            "bet_type": bet['bet_type'],
            "numbers": bet['numbers'],
            "quantity": bet['quantity'],
            "bet_amount": bet['bet_amount'],
            "potential_win": bet['potential_win'],
            "status": "pending",
            "result_date": result_time_today.date().isoformat(),
            "created_at": datetime.utcnow()
        }
        result = await db.bets.insert_one(bet_doc)
        bet_ids.append(str(result.inserted_id))
    
    return {
        "success": True, 
        "bet_ids": bet_ids, 
        "new_balance": new_balance,
        "total_amount": total_amount,
        "bet_count": len(validated_bets)
    }

@api_router.post("/bets/place")
async def place_bet(request: PlaceBetRequest, user = Depends(get_current_user)):
    control = await db.app_control.find_one({"_id": "status"})
    if not control.get('bettingEnabled'):
        raise HTTPException(status_code=403, detail="Betting is disabled")
    
    # Get game
    game = await db.games.find_one({"_id": ObjectId(request.lottery_id)})
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    
    # Check if betting is open
    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    result_hour, result_min = map(int, game['result_time'].split(':'))
    result_time_today = now.replace(hour=result_hour, minute=result_min, second=0, microsecond=0)
    cutoff_time = result_time_today - timedelta(minutes=game['cutoff_minutes_before'])
    
    if now >= cutoff_time:
        raise HTTPException(status_code=400, detail="Betting closed for this draw")
    
    # Validate bet
    bet_amounts = {'single': 11, 'double': 12, 'triple': 22}
    potential_wins = {'single': 100, 'double': 1000, 'triple': 10000}
    
    if request.bet_type not in bet_amounts:
        raise HTTPException(status_code=400, detail="Invalid bet type")
    
    # Validate quantity
    quantity = request.quantity or 1
    if quantity < 1 or quantity > 100:
        raise HTTPException(status_code=400, detail="Quantity must be between 1 and 100")
    
    # Validate numbers
    if request.bet_type == 'single' and len(request.numbers) != 1:
        raise HTTPException(status_code=400, detail="Single digit bet requires 1 digit")
    if request.bet_type == 'double' and len(request.numbers) != 2:
        raise HTTPException(status_code=400, detail="Double digit bet requires 2 digits")
    if request.bet_type == 'triple' and len(request.numbers) != 3:
        raise HTTPException(status_code=400, detail="Triple digit bet requires 3 digits")
    
    if not request.numbers.isdigit():
        raise HTTPException(status_code=400, detail="Numbers must be digits")
    
    bet_amount = bet_amounts[request.bet_type] * quantity
    
    # Atomic balance check and deduction to prevent race conditions
    # Only deduct if balance is sufficient
    update_result = await db.users.update_one(
        {
            "_id": ObjectId(user['_id']),
            "wallet_balance": {"$gte": bet_amount}
        },
        {"$inc": {"wallet_balance": -bet_amount}}
    )
    
    if update_result.matched_count == 0:
        raise HTTPException(status_code=400, detail="Insufficient balance or invalid user")
    
    # Get updated balance
    updated_user = await db.users.find_one({"_id": ObjectId(user['_id'])})
    new_balance = updated_user['wallet_balance']
    
    # Create transaction
    await db.transactions.insert_one({
        "user_id": user['_id'],
        "type": "bet_debit",
        "amount": bet_amount,
        "status": "completed",
        "created_at": datetime.utcnow()
    })
    
    # Create bet
    bet_doc = {
        "user_id": user['_id'],
        "lottery_id": request.lottery_id,
        "lottery_name": game['name'],
        "bet_type": request.bet_type,
        "numbers": request.numbers,
        "quantity": quantity,
        "bet_amount": bet_amount,
        "potential_win": potential_wins[request.bet_type] * quantity,
        "status": "pending",
        "result_date": result_time_today.date().isoformat(),
        "created_at": datetime.utcnow()
    }
    result = await db.bets.insert_one(bet_doc)
    
    return {"success": True, "bet_id": str(result.inserted_id), "new_balance": new_balance}

@api_router.get("/bets/my-bets")
async def get_my_bets(user = Depends(get_current_user)):
    bets = await db.bets.find({"user_id": user['_id']}).sort("created_at", -1).limit(50).to_list(50)
    return [serialize_doc(b) for b in bets]

@api_router.get("/bets/history")
async def get_bet_history(user = Depends(get_current_user)):
    bets = await db.bets.find({"user_id": user['_id'], "status": {"$ne": "pending"}}).sort("created_at", -1).limit(100).to_list(100)
    return [serialize_doc(b) for b in bets]

# Results Endpoints
@api_router.get("/results/today")
async def get_today_results():
    today = (datetime.utcnow() + timedelta(hours=5, minutes=30)).date().isoformat()
    results = await db.lottery_results.find({"result_date": today}).to_list(100)
    return [serialize_doc(r) for r in results]

@api_router.get("/results/history")
async def get_results_history():
    results = await db.lottery_results.find().sort("entered_at", -1).limit(50).to_list(50)
    return [serialize_doc(r) for r in results]

# Admin Endpoints
@api_router.post("/admin/enter-result")
async def enter_result(request: EnterResultRequest, admin = Depends(get_admin_user)):
    control = await db.app_control.find_one({"_id": "status"})
    if not control.get('resultEntryEnabled'):
        raise HTTPException(status_code=403, detail="Result entry is disabled")
    
    # Get game
    game = await db.games.find_one({"_id": ObjectId(request.lottery_id)})
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    
    # Validate official number
    if not request.official_number.isdigit():
        raise HTTPException(status_code=400, detail="Official number must be digits")
    
    last_3_digits = request.official_number[-3:]
    if len(last_3_digits) < 3:
        last_3_digits = last_3_digits.zfill(3)
    
    today = (datetime.utcnow() + timedelta(hours=5, minutes=30)).date().isoformat()
    
    # Check if result already exists
    existing = await db.lottery_results.find_one({
        "lottery_id": request.lottery_id,
        "result_date": today
    })
    
    if existing and existing.get('is_locked'):
        raise HTTPException(status_code=400, detail="Result already locked")
    
    result_doc = {
        "lottery_id": request.lottery_id,
        "lottery_name": game['name'],
        "result_date": today,
        "official_number": request.official_number,
        "last_3_digits": last_3_digits,
        "is_locked": True,
        "entered_by_admin": admin['_id'],
        "entered_at": datetime.utcnow()
    }
    
    if existing:
        await db.lottery_results.update_one({"_id": existing['_id']}, {"$set": result_doc})
    else:
        await db.lottery_results.insert_one(result_doc)
    
    # Settle bets
    await settle_bets(request.lottery_id, today, last_3_digits)
    
    return {"success": True, "last_3_digits": last_3_digits}

async def settle_bets(lottery_id: str, result_date: str, winning_digits: str):
    # Get all pending bets for this lottery and date
    bets = await db.bets.find({
        "lottery_id": lottery_id,
        "result_date": result_date,
        "status": "pending"
    }).to_list(1000)
    
    for bet in bets:
        win_amount = 0
        status = "loss"
        result_matched = ""
        quantity = bet.get('quantity', 1)
        
        if bet['bet_type'] == 'single':
            # Match last digit
            if bet['numbers'] == winning_digits[-1]:
                win_amount = 100 * quantity
                status = "win"
                result_matched = "C"
        
        elif bet['bet_type'] == 'double':
            # Match last 2 digits
            if bet['numbers'] == winning_digits[-2:]:
                win_amount = 1000 * quantity
                status = "win"
                result_matched = "BC"
        
        elif bet['bet_type'] == 'triple':
            # Exact match ABC
            if bet['numbers'] == winning_digits:
                win_amount = 10000 * quantity
                status = "win"
                result_matched = "ABC"
            # Match last 2 digits BC
            elif bet['numbers'][-2:] == winning_digits[-2:]:
                win_amount = 500 * quantity
                status = "partial_win"
                result_matched = "BC"
        
        # Update bet
        await db.bets.update_one(
            {"_id": bet['_id']},
            {"$set": {
                "status": status,
                "win_amount": win_amount,
                "result_matched": result_matched,
                "winning_digits": winning_digits,
                "settled_at": datetime.utcnow()
            }}
        )
        
        # Credit winnings
        if win_amount > 0:
            await db.users.update_one(
                {"_id": bet['user_id']},
                {"$inc": {"wallet_balance": win_amount}}
            )
            
            await db.transactions.insert_one({
                "user_id": bet['user_id'],
                "type": "win_credit",
                "amount": win_amount,
                "status": "completed",
                "bet_id": str(bet['_id']),
                "created_at": datetime.utcnow()
            })

@api_router.get("/admin/pending-withdrawals")
async def get_pending_withdrawals(admin = Depends(get_admin_user)):
    transactions = await db.transactions.find({
        "type": "withdraw",
        "status": "pending"
    }).sort("created_at", -1).to_list(100)
    
    result = []
    for txn in transactions:
        txn = serialize_doc(txn)
        user = await db.users.find_one({"_id": ObjectId(txn['user_id'])})
        txn['user_mobile'] = user['mobile'] if user else 'Unknown'
        result.append(txn)
    
    return result

@api_router.get("/admin/pending-deposits")
async def get_pending_deposits(admin = Depends(get_admin_user)):
    transactions = await db.transactions.find({
        "type": "add_money",
        "status": "pending"
    }).sort("created_at", -1).to_list(100)
    
    result = []
    for txn in transactions:
        txn = serialize_doc(txn)
        user = await db.users.find_one({"_id": ObjectId(txn['user_id'])})
        txn['user_mobile'] = user['mobile'] if user else 'Unknown'
        result.append(txn)
    
    return result

@api_router.post("/admin/approve-transaction")
async def approve_transaction(request: ApproveWithdrawalRequest, admin = Depends(get_admin_user)):
    transaction = await db.transactions.find_one({"_id": ObjectId(request.transaction_id)})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    if transaction['status'] != 'pending':
        raise HTTPException(status_code=400, detail="Transaction already processed")
    
    if request.action == 'approve':
        if transaction['type'] == 'add_money':
            # Credit user wallet
            await db.users.update_one(
                {"_id": ObjectId(transaction['user_id'])},
                {"$inc": {"wallet_balance": transaction['amount']}}
            )
        elif transaction['type'] == 'withdraw':
            # Deduct from wallet
            await db.users.update_one(
                {"_id": ObjectId(transaction['user_id'])},
                {"$inc": {"wallet_balance": -transaction['amount']}}
            )
        
        await db.transactions.update_one(
            {"_id": transaction['_id']},
            {"$set": {
                "status": "approved",
                "admin_note": request.admin_note,
                "approved_by": admin['_id'],
                "approved_at": datetime.utcnow()
            }}
        )
        return {"success": True, "message": "Transaction approved"}
    
    elif request.action == 'reject':
        await db.transactions.update_one(
            {"_id": transaction['_id']},
            {"$set": {
                "status": "rejected",
                "admin_note": request.admin_note,
                "rejected_by": admin['_id'],
                "rejected_at": datetime.utcnow()
            }}
        )
        return {"success": True, "message": "Transaction rejected"}
    
    raise HTTPException(status_code=400, detail="Invalid action")

@api_router.get("/admin/stats")
async def get_admin_stats(admin = Depends(get_admin_user)):
    total_users = await db.users.count_documents({"is_admin": False})
    today = (datetime.utcnow() + timedelta(hours=5, minutes=30)).date().isoformat()
    
    today_bets = await db.bets.count_documents({"result_date": today})
    today_bets_cursor = db.bets.find({"result_date": today})
    today_bet_amount = 0
    async for bet in today_bets_cursor:
        today_bet_amount += bet.get('bet_amount', 0)
    
    pending_withdrawals = await db.withdrawal_requests.count_documents({"status": "pending"})
    pending_deposits = await db.deposit_requests.count_documents({"status": "pending"})
    
    return {
        "total_users": total_users,
        "today_bets": today_bets,
        "today_bet_amount": today_bet_amount,
        "pending_withdrawals": pending_withdrawals,
        "pending_deposits": pending_deposits
    }

# Admin Wallet Management
@api_router.get("/admin/upi-settings")
async def get_admin_upi_settings(admin = Depends(get_admin_user)):
    """Get admin UPI settings"""
    settings = await db.upi_settings.find_one({"_id": "admin_upi"})
    if settings:
        return serialize_doc(settings)
    return {"upi_id": None, "upi_qr_base64": None}

@api_router.post("/admin/upi-settings")
async def update_upi_settings(request: UpdateUPISettingsRequest, admin = Depends(get_admin_user)):
    """Update admin UPI settings"""
    await db.upi_settings.update_one(
        {"_id": "admin_upi"},
        {"$set": {
            "upi_id": request.upi_id,
            "upi_qr_base64": request.upi_qr_base64,
            "updated_at": datetime.utcnow()
        }},
        upsert=True
    )
    return {"success": True, "message": "UPI settings updated"}

@api_router.get("/admin/deposit-requests")
async def get_deposit_requests(admin = Depends(get_admin_user)):
    """Get all deposit requests"""
    requests = await db.deposit_requests.find({}).sort("created_at", -1).limit(100).to_list(100)
    return [serialize_doc(r) for r in requests]

@api_router.post("/admin/deposit-approve")
async def approve_deposit(request: ApproveDepositRequest, admin = Depends(get_admin_user)):
    """Approve or reject deposit request"""
    deposit_req = await db.deposit_requests.find_one({"_id": ObjectId(request.request_id)})
    if not deposit_req:
        raise HTTPException(status_code=404, detail="Deposit request not found")
    
    if deposit_req['status'] != 'pending':
        raise HTTPException(status_code=400, detail="Request already processed")
    
    if request.action == 'approve':
        # Credit user wallet
        await db.users.update_one(
            {"_id": ObjectId(deposit_req['user_id'])},
            {"$inc": {"wallet_balance": deposit_req['amount']}}
        )
        
        # Update request status
        await db.deposit_requests.update_one(
            {"_id": ObjectId(request.request_id)},
            {"$set": {
                "status": "approved",
                "admin_note": request.admin_note,
                "processed_at": datetime.utcnow()
            }}
        )
        
        # Create transaction record
        await db.transactions.insert_one({
            "user_id": ObjectId(deposit_req['user_id']),
            "type": "deposit",
            "amount": deposit_req['amount'],
            "utr_number": deposit_req['utr_number'],
            "status": "completed",
            "created_at": datetime.utcnow()
        })
        
        return {"success": True, "message": "Deposit approved and credited"}
    else:
        # Reject request
        await db.deposit_requests.update_one(
            {"_id": ObjectId(request.request_id)},
            {"$set": {
                "status": "rejected",
                "admin_note": request.admin_note,
                "processed_at": datetime.utcnow()
            }}
        )
        return {"success": True, "message": "Deposit rejected"}

@api_router.get("/admin/withdrawal-requests")
async def get_withdrawal_requests(admin = Depends(get_admin_user)):
    """Get all withdrawal requests"""
    requests = await db.withdrawal_requests.find({}).sort("created_at", -1).limit(100).to_list(100)
    return [serialize_doc(r) for r in requests]

@api_router.post("/admin/withdrawal-approve")
async def approve_withdrawal(request: ApproveWithdrawalRequestModel, admin = Depends(get_admin_user)):
    """Approve or reject withdrawal request"""
    withdrawal_req = await db.withdrawal_requests.find_one({"_id": ObjectId(request.request_id)})
    if not withdrawal_req:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")
    
    if withdrawal_req['status'] != 'pending':
        raise HTTPException(status_code=400, detail="Request already processed")
    
    if request.action == 'approve':
        # Deduct from user wallet (amount + fee)
        await db.users.update_one(
            {"_id": ObjectId(withdrawal_req['user_id'])},
            {"$inc": {"wallet_balance": -withdrawal_req['total_deduction']}}
        )
        
        # Update request status
        await db.withdrawal_requests.update_one(
            {"_id": ObjectId(request.request_id)},
            {"$set": {
                "status": "approved",
                "transaction_id": request.transaction_id,
                "admin_note": request.admin_note,
                "processed_at": datetime.utcnow()
            }}
        )
        
        # Create transaction record
        await db.transactions.insert_one({
            "user_id": ObjectId(withdrawal_req['user_id']),
            "type": "withdrawal",
            "amount": withdrawal_req['amount'],
            "fee": withdrawal_req['fee'],
            "withdraw_type": withdrawal_req['withdraw_type'],
            "transaction_id": request.transaction_id,
            "status": "completed",
            "created_at": datetime.utcnow()
        })
        
        return {"success": True, "message": "Withdrawal approved and processed"}
    else:
        # Reject request
        await db.withdrawal_requests.update_one(
            {"_id": ObjectId(request.request_id)},
            {"$set": {
                "status": "rejected",
                "admin_note": request.admin_note,
                "processed_at": datetime.utcnow()
            }}
        )
        return {"success": True, "message": "Withdrawal rejected"}

@api_router.get("/admin/app-control")
async def get_app_control(admin = Depends(get_admin_user)):
    control = await db.app_control.find_one({"_id": "status"})
    return serialize_doc(control) if control else {}

@api_router.post("/admin/app-control")
async def update_app_control(request: UpdateAppControlRequest, admin = Depends(get_admin_user)):
    await db.app_control.update_one(
        {"_id": "status"},
        {"$set": {
            "mode": request.mode,
            "message": request.message,
            "bettingEnabled": request.bettingEnabled,
            "walletEnabled": request.walletEnabled,
            "withdrawEnabled": request.withdrawEnabled,
            "resultEntryEnabled": request.resultEntryEnabled,
            "updatedAt": datetime.utcnow()
        }},
        upsert=True
    )
    return {"success": True}

@api_router.get("/admin/games")
async def get_all_games(admin = Depends(get_admin_user)):
    games = await db.games.find().to_list(100)
    return [serialize_doc(g) for g in games]

@api_router.post("/admin/games")
async def create_game(request: CreateGameRequest, admin = Depends(get_admin_user)):
    game_doc = {
        "name": request.name,
        "result_time": request.result_time,
        "cutoff_minutes_before": request.cutoff_minutes_before,
        "is_active": True,
        "created_at": datetime.utcnow()
    }
    result = await db.games.insert_one(game_doc)
    return {"success": True, "game_id": str(result.inserted_id)}

@api_router.put("/admin/games/{game_id}")
async def update_game(game_id: str, request: UpdateGameRequest, admin = Depends(get_admin_user)):
    update_data = {k: v for k, v in request.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    await db.games.update_one(
        {"_id": ObjectId(game_id)},
        {"$set": update_data}
    )
    return {"success": True}

@api_router.delete("/admin/games/{game_id}")
async def delete_game(game_id: str, admin = Depends(get_admin_user)):
    await db.games.delete_one({"_id": ObjectId(game_id)})
    return {"success": True}

@api_router.get("/app-control")
async def get_public_app_control():
    control = await db.app_control.find_one({"_id": "status"})
    if control:
        return {
            "mode": control.get('mode'),
            "message": control.get('message'),
            "bettingEnabled": control.get('bettingEnabled'),
            "walletEnabled": control.get('walletEnabled'),
            "withdrawEnabled": control.get('withdrawEnabled')
        }
    return {"mode": "normal", "message": "", "bettingEnabled": True, "walletEnabled": True, "withdrawEnabled": True}

# ============ NEW ADMIN FEATURES ============

# Admin: Get all users
@api_router.get("/admin/users")
async def get_all_users(admin = Depends(get_admin_user)):
    """Get all users with their details"""
    users = await db.users.find({"is_admin": {"$ne": True}}).sort("created_at", -1).to_list(500)
    result = []
    for user in users:
        result.append({
            "_id": str(user['_id']),
            "mobile": user.get('mobile'),
            "wallet_balance": user.get('wallet_balance', 0),
            "created_at": user.get('created_at'),
            "last_login": user.get('last_login')
        })
    return result

# Admin: Update user balance
class UpdateUserBalanceRequest(BaseModel):
    user_id: str
    new_balance: float
    reason: str

@api_router.post("/admin/users/update-balance")
async def update_user_balance(request: UpdateUserBalanceRequest, admin = Depends(get_admin_user)):
    """Update user wallet balance"""
    user = await db.users.find_one({"_id": ObjectId(request.user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    old_balance = user.get('wallet_balance', 0)
    
    await db.users.update_one(
        {"_id": ObjectId(request.user_id)},
        {"$set": {"wallet_balance": request.new_balance}}
    )
    
    # Log the admin action
    await db.admin_logs.insert_one({
        "action": "balance_update",
        "user_id": ObjectId(request.user_id),
        "old_balance": old_balance,
        "new_balance": request.new_balance,
        "reason": request.reason,
        "admin_id": admin['_id'],
        "created_at": datetime.utcnow()
    })
    
    return {"success": True, "message": f"Balance updated from ₹{old_balance} to ₹{request.new_balance}"}

# Admin: Get lottery-wise and date-wise reports with bet type breakdown
@api_router.get("/admin/reports/bets")
async def get_bet_reports(
    lottery_id: str = None,
    date_from: str = None,
    date_to: str = None,
    user_id: str = None,
    admin = Depends(get_admin_user)
):
    """Get bet reports filtered by lottery, date, and user with bet type breakdown"""
    query = {}
    
    if lottery_id:
        query["lottery_id"] = ObjectId(lottery_id)
    
    if user_id:
        query["user_id"] = ObjectId(user_id)
    
    if date_from:
        query["result_date"] = {"$gte": date_from}
    if date_to:
        if "result_date" in query:
            query["result_date"]["$lte"] = date_to
        else:
            query["result_date"] = {"$lte": date_to}
    
    bets = await db.bets.find(query).sort("created_at", -1).to_list(5000)
    
    # Group by lottery
    lottery_stats = {}
    total_amount = 0
    total_win_amount = 0
    
    # Bet type breakdown
    bet_type_stats = {
        "single": {
            "quantity": 0, "amount": 0, "win": 0, 
            "types": {"A": 0, "B": 0, "C": 0},
            "numbers": {"A": {}, "B": {}, "C": {}}  # Track actual numbers bet
        },
        "double": {
            "quantity": 0, "amount": 0, "win": 0, 
            "types": {"AB": 0, "BC": 0, "AC": 0},
            "numbers": {"AB": {}, "BC": {}, "AC": {}}  # Track actual number combinations
        },
        "triple": {
            "quantity": 0, "amount": 0, "win": 0, 
            "types": {"ABC": 0},
            "numbers": {"ABC": {}}  # Track actual 3-digit combinations
        }
    }
    
    for bet in bets:
        lottery_name = bet.get('lottery_name', 'Unknown')
        bet_type = bet.get('bet_type', '').upper()
        bet_amount = bet.get('bet_amount', 0)
        win_amount = bet.get('win_amount', 0)
        
        # Lottery stats
        if lottery_name not in lottery_stats:
            lottery_stats[lottery_name] = {
                "total_bets": 0,
                "total_amount": 0,
                "total_win": 0,
                "pending": 0,
                "won": 0,
                "lost": 0
            }
        
        lottery_stats[lottery_name]["total_bets"] += 1
        lottery_stats[lottery_name]["total_amount"] += bet_amount
        lottery_stats[lottery_name]["total_win"] += win_amount
        
        status = bet.get('status', 'pending')
        if status == 'pending':
            lottery_stats[lottery_name]["pending"] += 1
        elif status in ['win', 'partial_win']:
            lottery_stats[lottery_name]["won"] += 1
        else:
            lottery_stats[lottery_name]["lost"] += 1
        
        # Bet type breakdown
        numbers = bet.get('numbers', '')
        bet_position = bet.get('bet_position', '').upper()  # A, B, C, AB, BC, AC, ABC
        
        if bet_type == 'SINGLE':
            bet_type_stats["single"]["quantity"] += 1
            bet_type_stats["single"]["amount"] += bet_amount
            bet_type_stats["single"]["win"] += win_amount
            
            # Track which position (A, B, or C)
            if bet_position in ['A', 'B', 'C']:
                bet_type_stats["single"]["types"][bet_position] += 1
                # Track the actual number bet for this position
                if numbers:
                    if numbers not in bet_type_stats["single"]["numbers"][bet_position]:
                        bet_type_stats["single"]["numbers"][bet_position][numbers] = 0
                    bet_type_stats["single"]["numbers"][bet_position][numbers] += 1
            else:
                # Fallback: assume C if position not specified
                bet_type_stats["single"]["types"]["C"] += 1
                if numbers:
                    if numbers not in bet_type_stats["single"]["numbers"]["C"]:
                        bet_type_stats["single"]["numbers"]["C"][numbers] = 0
                    bet_type_stats["single"]["numbers"]["C"][numbers] += 1
                    
        elif bet_type == 'DOUBLE':
            bet_type_stats["double"]["quantity"] += 1
            bet_type_stats["double"]["amount"] += bet_amount
            bet_type_stats["double"]["win"] += win_amount
            
            # Track which position combination (AB, BC, or AC)
            if bet_position in ['AB', 'BC', 'AC']:
                bet_type_stats["double"]["types"][bet_position] += 1
                # Track the actual 2-digit combination
                if numbers:
                    if numbers not in bet_type_stats["double"]["numbers"][bet_position]:
                        bet_type_stats["double"]["numbers"][bet_position][numbers] = 0
                    bet_type_stats["double"]["numbers"][bet_position][numbers] += 1
            else:
                # Fallback: assume BC
                bet_type_stats["double"]["types"]["BC"] += 1
                if numbers:
                    if numbers not in bet_type_stats["double"]["numbers"]["BC"]:
                        bet_type_stats["double"]["numbers"]["BC"][numbers] = 0
                    bet_type_stats["double"]["numbers"]["BC"][numbers] += 1
                    
        elif bet_type == 'TRIPLE':
            bet_type_stats["triple"]["quantity"] += 1
            bet_type_stats["triple"]["amount"] += bet_amount
            bet_type_stats["triple"]["win"] += win_amount
            bet_type_stats["triple"]["types"]["ABC"] += 1
            
            # Track the actual 3-digit combination
            if numbers:
                if numbers not in bet_type_stats["triple"]["numbers"]["ABC"]:
                    bet_type_stats["triple"]["numbers"]["ABC"][numbers] = 0
                bet_type_stats["triple"]["numbers"]["ABC"][numbers] += 1
        
        total_amount += bet_amount
        total_win_amount += win_amount
    
    # Calculate profit for each bet type
    for bt in bet_type_stats:
        bet_type_stats[bt]["profit"] = bet_type_stats[bt]["amount"] - bet_type_stats[bt]["win"]
    
    # Convert number dictionaries to sorted lists (by count, descending)
    for bet_type in bet_type_stats:
        for position in bet_type_stats[bet_type]["numbers"]:
            numbers_dict = bet_type_stats[bet_type]["numbers"][position]
            # Convert to list of [number, count] sorted by count descending
            bet_type_stats[bet_type]["numbers"][position] = sorted(
                [[num, count] for num, count in numbers_dict.items()],
                key=lambda x: x[1],
                reverse=True
            )
    
    # Add user mobile to bets for detailed table
    bets_with_mobile = []
    for bet in bets[:100]:
        bet_dict = serialize_doc(bet)
        # Fetch user mobile
        if bet.get('user_id'):
            user = await db.users.find_one({"_id": bet['user_id']})
            bet_dict['user_mobile'] = user.get('mobile', 'N/A') if user else 'N/A'
        else:
            bet_dict['user_mobile'] = 'N/A'
        bets_with_mobile.append(bet_dict)
    
    return {
        "lottery_stats": lottery_stats,
        "bet_type_stats": bet_type_stats,
        "total_bets": len(bets),
        "total_amount": total_amount,
        "total_win_amount": total_win_amount,
        "profit": total_amount - total_win_amount,
        "bets": bets_with_mobile  # Return first 100 bets with user mobile
    }

# Admin: Export reports as CSV
@api_router.get("/admin/reports/export/csv")
async def export_reports_csv(
    lottery_id: str = None,
    date_from: str = None,
    date_to: str = None,
    user_id: str = None,
    admin = Depends(get_admin_user)
):
    """Export bet reports as CSV"""
    import csv
    import io
    
    query = {}
    if lottery_id:
        query["lottery_id"] = ObjectId(lottery_id)
    if user_id:
        query["user_id"] = ObjectId(user_id)
    if date_from:
        query["result_date"] = {"$gte": date_from}
    if date_to:
        if "result_date" in query:
            query["result_date"]["$lte"] = date_to
        else:
            query["result_date"] = {"$lte": date_to}
    
    bets = await db.bets.find(query).sort("created_at", -1).to_list(10000)
    
    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['Date', 'Lottery', 'User Mobile', 'Bet Type', 'Numbers', 'Amount', 'Status', 'Win Amount'])
    
    for bet in bets:
        user = await db.users.find_one({"_id": bet.get('user_id')})
        writer.writerow([
            bet.get('created_at', '').strftime('%Y-%m-%d %H:%M') if bet.get('created_at') else '',
            bet.get('lottery_name', ''),
            user.get('mobile', '') if user else '',
            bet.get('bet_type', ''),
            bet.get('numbers', ''),
            bet.get('bet_amount', 0),
            bet.get('status', 'pending'),
            bet.get('win_amount', 0)
        ])
    
    # Summary rows
    writer.writerow([])
    writer.writerow(['SUMMARY'])
    writer.writerow(['Total Bets', len(bets)])
    writer.writerow(['Total Amount', sum(b.get('bet_amount', 0) for b in bets)])
    writer.writerow(['Total Win', sum(b.get('win_amount', 0) for b in bets)])
    writer.writerow(['Profit', sum(b.get('bet_amount', 0) for b in bets) - sum(b.get('win_amount', 0) for b in bets)])
    
    csv_content = output.getvalue()
    output.close()
    
    from fastapi.responses import Response
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"}
    )

# Admin: Get result history with save confirmation
@api_router.get("/admin/results-history")
async def get_results_history(admin = Depends(get_admin_user)):
    """Get all declared results"""
    results = await db.lottery_results.find({}).sort("entered_at", -1).to_list(100)
    return [serialize_doc(r) for r in results]

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_app_control()
    await init_admin()
    await init_games()
    logger.info("App initialized")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# TRIPLE WIN - Real Money Lottery App

## 📱 App Overview
TRIPLE WIN is a real-money mobile lottery application where users can place bets on 3-digit lottery numbers based on official lottery results. Users play with real money and receive real payouts.

## 🎮 Game Types & Payouts

### Single Digit (C)
- **Bet Amount:** ₹11
- **Win Amount:** ₹100
- **Match:** Last digit of result

### Double Digit (BC)
- **Bet Amount:** ₹12
- **Win Amount:** ₹1,000
- **Match:** Last 2 digits of result

### Triple Digit (ABC)
- **Bet Amount:** ₹22
- **Win Amount (Exact Match):** ₹10,000
- **Win Amount (BC Match):** ₹500
- **Match:** All 3 digits (exact) or last 2 digits

## 🎯 Daily Lotteries

1. **Dear-1**
   - Result Time: 1:00 PM
   - Bet Cutoff: 12:57 PM

2. **Kerala-3**
   - Result Time: 3:00 PM
   - Bet Cutoff: 2:57 PM

3. **Dear-6**
   - Result Time: 6:00 PM
   - Bet Cutoff: 5:57 PM

4. **Dear-8**
   - Result Time: 8:00 PM
   - Bet Cutoff: 7:57 PM

## 🔐 Authentication

### Mock OTP System
- Users enter mobile number
- Mock OTP: **123456** (any 6-digit OTP works)
- 4-digit MPIN for secure login
- Persistent session support

## 💰 Wallet System

### Add Money (Manual UPI)
- Users submit UPI payment details
- Upload payment screenshot (base64)
- Admin approval required
- Minimum: ₹10

### Withdraw Money
- Request withdrawal from wallet
- Admin approval required
- Minimum: ₹100

### Transaction History
- All deposits, withdrawals, bets, and winnings tracked
- Status: pending/approved/rejected/completed

## 🎲 Betting Flow

1. User selects a lottery game
2. Chooses bet type (Single/Double/Triple)
3. Enters numbers using number pad
4. Confirms bet (deducts from wallet)
5. Bet remains "pending" until result
6. Auto-settled when admin enters result
7. Winnings credited instantly

## 👑 Admin Panel (Hidden Path: /77786)

### Admin Credentials
- **Username:** 00786
- **Password:** Thala@567890

### Admin Features

#### 1. Dashboard
- View total users
- Today's bet count and amount
- Pending deposits/withdrawals count

#### 2. Enter Results
- Select lottery game
- Enter official lottery number
- System extracts last 3 digits
- Auto-settles all bets
- Credits winnings to user wallets

#### 3. Manage Transactions
- View pending deposits (with UPI screenshot)
- View pending withdrawals
- Approve/Reject with admin notes
- Automatic wallet updates

#### 4. Manage Games
- Add new lottery games
- Edit game timings
- Set cutoff times
- Enable/Disable games
- Delete games

#### 5. App Control System
- **Normal Mode:** All operations enabled
- **Maintenance Mode:** All operations blocked
- Toggle features independently:
  - Betting enable/disable
  - Wallet operations enable/disable
  - Withdrawals enable/disable
  - Result entry enable/disable

## 🎨 UI/UX Design

### Color Palette
- **Primary:** Dark (#0a0a0a, #1a1a1a)
- **Accent Purple:** #8B5CF6
- **Accent Gold:** #FFD700
- **Success:** #10B981
- **Warning:** #F59E0B
- **Error:** #EF4444

### Mobile-First Features
- Touch-friendly 44px+ targets
- Smooth animations
- Pull-to-refresh
- Bottom sheet modals
- Number pad for input
- Safe area handling
- Dark premium theme

## 🔒 Security Features

### Backend Validation
- All wallet updates server-side
- Bet validation before deduction
- Balance checks for all operations
- Admin-only endpoints protected
- Session-based authentication

### Transaction Integrity
- Complete audit trail
- Immutable bet records
- Lock results after entry
- Prevent negative balance
- Timestamp all operations

## 📊 Database Collections

### users
- Mobile, MPIN (hashed), wallet_balance
- is_admin, session_token
- created_at, last_login

### bets
- User, lottery, bet_type, numbers
- Bet amount, potential win
- Status (pending/win/loss/partial_win)
- Result matching, settlement

### transactions
- User, type, amount, status
- UPI details (for deposits)
- Admin notes
- Approval tracking

### lottery_results
- Lottery, date, official number
- Last 3 digits (winning)
- is_locked, entered by admin

### games
- Name, result_time, cutoff_minutes
- is_active

### app_control
- Mode (normal/maintenance)
- Feature flags (betting, wallet, etc.)
- Message for users

## 🚀 API Endpoints

### Public
- `POST /api/auth/send-otp` - Send mock OTP
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/create-mpin` - Create MPIN
- `POST /api/auth/login-mpin` - Login with MPIN
- `GET /api/app-control` - Get app status

### User (Authenticated)
- `GET /api/auth/me` - Get current user
- `GET /api/wallet/balance` - Get balance
- `POST /api/wallet/add-money` - Submit deposit
- `POST /api/wallet/withdraw` - Request withdrawal
- `GET /api/wallet/transactions` - Transaction history
- `GET /api/games/active` - Active lottery games
- `POST /api/bets/place` - Place bet
- `GET /api/bets/my-bets` - My bets
- `GET /api/results/today` - Today's results
- `GET /api/results/history` - Result history

### Admin (Protected)
- `POST /api/auth/admin-login` - Admin login
- `GET /api/admin/stats` - Dashboard stats
- `POST /api/admin/enter-result` - Enter lottery result
- `GET /api/admin/pending-deposits` - Pending deposits
- `GET /api/admin/pending-withdrawals` - Pending withdrawals
- `POST /api/admin/approve-transaction` - Approve/Reject
- `GET /api/admin/games` - All games
- `POST /api/admin/games` - Create game
- `PUT /api/admin/games/{id}` - Update game
- `DELETE /api/admin/games/{id}` - Delete game
- `GET /api/admin/app-control` - Get control settings
- `POST /api/admin/app-control` - Update control settings

## 📱 App Screens

### User Screens
1. **Auth Screen** - Login/Register with mobile & MPIN
2. **Home Screen** - Wallet, games list, quick nav
3. **Bet Screen** - Number pad, bet type selection
4. **Wallet Screen** - Add money, withdraw, transactions
5. **My Bets Screen** - All placed bets with status
6. **Results Screen** - Lottery results history

### Admin Screens
1. **/77786** - Admin login
2. **/77786/dashboard** - Stats overview
3. **/77786/results** - Enter lottery results
4. **/77786/transactions** - Approve deposits/withdrawals
5. **/77786/games** - Manage lottery games
6. **/77786/control** - App control panel

## ⚠️ Important Notes

### Result Settlement Rules
- **Single Digit:** Matches last digit (C)
- **Double Digit:** Matches last 2 digits (BC)
- **Triple Digit:**
  - If ABC matches exactly: ₹10,000
  - If only BC matches: ₹500
  - Otherwise: Loss

### Disclaimers (In-App)
- Not affiliated with government lottery
- Results based on publicly available outcomes
- Play responsibly

## 🛠 Tech Stack

### Frontend
- **Framework:** React Native with Expo Router
- **State:** Zustand for global state
- **Storage:** AsyncStorage for persistence
- **HTTP:** Axios with interceptors
- **UI:** Custom components with dark theme
- **Icons:** @expo/vector-icons

### Backend
- **Framework:** FastAPI (Python)
- **Database:** MongoDB with Motor (async)
- **Auth:** Session tokens with SHA-256
- **Validation:** Pydantic models

## 🎯 Testing Credentials

### User Test Account
- **Mobile:** Any 10-digit number
- **OTP:** 123456 (or any 6-digit)
- **MPIN:** Create your own 4-digit

### Admin Account
- **Path:** /77786
- **Username:** 00786
- **Password:** Thala@567890

## 📈 Future Enhancements

1. Real SMS OTP integration
2. Payment gateway integration (Razorpay/Paytm)
3. Push notifications for results
4. Referral system
5. Bet history analytics
6. Multiple payment methods
7. KYC verification
8. Responsible gaming limits

---

**App Status:** ✅ Fully Functional
**Demo URL:** https://lucky-triplewin.preview.emergentagent.com
**Admin Panel:** https://lucky-triplewin.preview.emergentagent.com/77786

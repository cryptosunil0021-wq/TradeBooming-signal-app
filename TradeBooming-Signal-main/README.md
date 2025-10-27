# TradeBooming 4.0 🚀

Professional Trading Signals Platform with AI-powered Market Analysis

## 📌 Overview

TradeBooming 4.0 ek complete trading signals platform hai jo real-time cryptocurrency trading signals provide karta hai. Yeh advanced technical analysis, Telegram integration, aur user management ke saath aata hai.

## 🛠 Tech Stack

**Backend:**
- FastAPI (Python 3.11)
- MongoDB (Motor async driver)
- JWT Authentication
- Telegram Bot Integration
- Binance API for Real-time Data

**Frontend:**
- React 19
- Tailwind CSS
- Radix UI Components
- Axios for API calls
- React Router for Navigation

## ✨ Features

### User Features:
- 🔐 Secure Registration & Login (with PIN)
- 📊 Real-time Trading Signals (LONG/SHORT)
- 💹 Live Price Updates from Binance
- 📈 Signal History & Performance Tracking
- 🎯 Risk Level Indicators
- 🔗 Referral System

### Admin Features:
- ✅ User Approval System
- 📝 Signal Creation & Management
- 🔍 AI Market Scanner (50+ coins)
- 📱 Telegram Broadcasting
- ⚙️ Settings Management
- 👥 User Management Dashboard

### Technical Features:
- 🤖 Advanced Technical Analysis (RSI, MACD, Bollinger Bands)
- 📊 Multi-timeframe Analysis (5m + 15m)
- 🎯 Auto Risk/Reward Calculation
- 🔄 Auto Signal Status Updates
- 💰 Real-time Price Monitoring
- 📡 Binance API Integration

## 🚀 Quick Start (Local Development)

### Prerequisites:
- Python 3.11+
- Node.js 18+
- Yarn package manager
- MongoDB (local or Atlas)

### Backend Setup:
```bash
cd backend
pip install -r requirements.txt
# Edit .env file with your credentials
uvicorn server:app --reload
```

### Frontend Setup:
```bash
cd frontend
yarn install
yarn start
```

## 🌐 Deployment

**Render.com ke liye complete deployment guide:**
👉 [RENDER_DEPLOYMENT_GUIDE.md](./RENDER_DEPLOYMENT_GUIDE.md) padhen

### Quick Deployment:
1. Code ko GitHub par push karein
2. Render dashboard mein Blueprint use karein
3. `render.yaml` automatically detect hoga
4. Environment variables verify karein
5. Deploy button click karein!

## 📁 Project Structure

```
/app/
├── backend/
│   ├── server.py           # Main FastAPI application
│   ├── requirements.txt    # Python dependencies
│   └── .env               # Environment variables
├── frontend/
│   ├── src/               # React source code
│   ├── public/            # Static assets
│   ├── package.json       # Node dependencies
│   └── .env              # Frontend env variables
├── render.yaml            # Render deployment config
└── RENDER_DEPLOYMENT_GUIDE.md  # Detailed deployment guide
```

## 🔐 Environment Variables

### Backend (.env):
```env
MONGO_URL=your_mongodb_connection_string
DB_NAME=tradebooming_db
JWT_SECRET=your_secret_key
CORS_ORIGINS=your_frontend_url
```

### Frontend (.env):
```env
REACT_APP_BACKEND_URL=your_backend_url
```

## 🎯 API Endpoints

### Authentication:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/admin-login` - Admin login
- `POST /api/auth/forgot-password` - Password reset

### Signals:
- `GET /api/signals` - Get all signals
- `GET /api/signals/active` - Get active signals
- `GET /api/signals/history` - Get signal history
- `POST /api/signals` - Create new signal (Admin)
- `POST /api/signals/scan-market` - AI Market Scanner

### Market Data:
- `GET /api/market/price/{symbol}` - Get real-time price
- `GET /api/signals/live-prices` - Get all signal prices

### Admin:
- `GET /api/admin/pending-users` - Get pending approvals
- `POST /api/admin/approve-user/{id}` - Approve user
- `GET /api/admin/users` - Get all users

## 👨‍💼 Default Admin Credentials

```
Email: cscvle0021@gmail.com
Password: Sunil#1998
PIN: 786456
```

⚠️ **IMPORTANT**: Production mein immediately password change karein!

## 📊 Trading Signals

### Signal Structure:
- **Coin**: Trading pair (e.g., BTC, ETH)
- **Direction**: LONG or SHORT
- **Entry Price**: Entry point
- **Targets**: 3 levels (1:2, 1:2.5, 1:3 ratio)
- **Stop Loss**: Risk management
- **Leverage**: Recommended leverage
- **Risk Level**: Low, Medium, High

### AI Market Scanner:
- 50+ coins ko real-time analyze karta hai
- Technical indicators use karta hai (RSI, MACD, BB)
- Multi-timeframe analysis (5m + 15m)
- Minimum 60% probability signals
- Auto risk/reward calculation

## 🤖 Telegram Integration

- **Bot Token**: Pre-configured
- **Channel**: @aakhri_trade
- Admin panel se directly signals broadcast kar sakte hain

## 📈 Performance

- Real-time price updates (5 seconds interval)
- Auto signal status transitions
- Background price monitoring
- Efficient API connection pooling
- Multiple Binance endpoints for reliability

## 🔧 Development

### Backend:
```bash
cd backend
pip install -r requirements.txt
uvicorn server:app --reload --port 8001
```

### Frontend:
```bash
cd frontend
yarn install
yarn start
```

### Testing:
```bash
# Backend API test
curl http://localhost:8001/api/

# Frontend
# Open http://localhost:3000 in browser
```

## 🐛 Common Issues

### Backend Issues:
- **MongoDB Connection**: Check MONGO_URL format
- **Import Errors**: Run `pip install -r requirements.txt`
- **Port Conflicts**: Change port in uvicorn command

### Frontend Issues:
- **API Connection**: Verify REACT_APP_BACKEND_URL
- **Build Errors**: Delete node_modules and `yarn install`
- **CORS Errors**: Check backend CORS_ORIGINS

## 📝 License

Private Project - TradeBooming 4.0

## 🙏 Support

Deployment ya koi technical issue ke liye [RENDER_DEPLOYMENT_GUIDE.md](./RENDER_DEPLOYMENT_GUIDE.md) refer karein.

---

**Built with ❤️ for Traders**

Version: 4.0
Last Updated: October 2025

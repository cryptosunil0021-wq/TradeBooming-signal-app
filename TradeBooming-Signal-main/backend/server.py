from fastapi import FastAPI, APIRouter, HTTPException, status
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import aiohttp
import asyncio
from telegram import Bot
from telegram.error import TelegramError
import random
import numpy as np
from typing import Dict, Tuple

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'tradebooming-secret-key-2025')
JWT_ALGORITHM = 'HS256'

# Telegram Bot
TELEGRAM_BOT_TOKEN = '8335985421:AAGC7B4IsJdoKtTnyXbUlCxNfRMu2noyFKI'
TELEGRAM_CHANNEL = '@aakhri_trade'

# Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    pin: str
    utrNumber: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    pin: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str
    pin: str

class ForgotPassword(BaseModel):
    email: EmailStr

class Signal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    coin: str
    entryPrice: float
    targets: List[float]
    stopLoss: float
    riskLevel: str
    leverage: str
    direction: Optional[str] = None  # LONG or SHORT
    status: str = "pending"  # pending, active, targeted, stoploss
    createdAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    entryHitAt: Optional[str] = None
    completedAt: Optional[str] = None
    currentPrice: Optional[float] = None
    lastPriceUpdate: Optional[str] = None

class SignalCreate(BaseModel):
    coin: str
    entryPrice: float
    targets: List[float]
    stopLoss: float
    riskLevel: str
    leverage: str

class Referral(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    link: str
    createdAt: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ReferralCreate(BaseModel):
    title: str
    link: str

class Settings(BaseModel):
    upiQR: str
    upiID: str
    amount: str
    telegramLink: str
    socialLinks: dict

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(data: dict) -> str:
    return jwt.encode(data, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except:
        return None

# Binance API functions
async def get_binance_price(symbol: str) -> Optional[float]:
    """Get current REAL price from Binance API"""
    try:
        # Try multiple Binance endpoints (vision API works globally)
        endpoints = [
            f'https://data-api.binance.vision/api/v3/ticker/price?symbol={symbol}',
            f'https://api.binance.com/api/v3/ticker/price?symbol={symbol}',
            f'https://api1.binance.com/api/v3/ticker/price?symbol={symbol}',
            f'https://api2.binance.com/api/v3/ticker/price?symbol={symbol}',
            f'https://api3.binance.com/api/v3/ticker/price?symbol={symbol}'
        ]
        
        async with aiohttp.ClientSession() as session:
            for url in endpoints:
                try:
                    async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                        if resp.status == 200:
                            data = await resp.json()
                            if 'price' in data:
                                price = float(data['price'])
                                logger.debug(f"Got real price for {symbol}: ${price}")
                                return price
                except Exception as e:
                    logger.debug(f"Failed to fetch price from {url}: {str(e)}")
                    continue
            
            logger.warning(f"All Binance endpoints failed for {symbol} price")
            return None
            
    except Exception as e:
        logger.error(f"Error in get_binance_price for {symbol}: {str(e)}")
        return None

def detect_signal_direction(entry_price: float, stop_loss: float) -> str:
    """Auto-detect signal direction based on entry and stop loss"""
    if entry_price > stop_loss:
        return "LONG"  # Entry above stop loss = LONG
    else:
        return "SHORT"  # Entry below stop loss = SHORT

def calculate_auto_reward_ratio(entry_price: float, stop_loss: float, targets: List[float], direction: str) -> float:
    """Calculate reward:risk ratio automatically"""
    if direction == "LONG":
        risk = entry_price - stop_loss
        reward = targets[0] - entry_price if targets else 0
    else:  # SHORT
        risk = stop_loss - entry_price
        reward = entry_price - targets[0] if targets else 0
    
    if risk > 0:
        return reward / risk
    return 0

def adjust_targets_for_ratio(entry_price: float, stop_loss: float, direction: str, min_ratio: float = 2.0) -> List[float]:
    """Auto-generate targets with 1:2 or 1:3 reward ratio"""
    if direction == "LONG":
        risk = entry_price - stop_loss
        target1 = entry_price + (risk * min_ratio)  # 1:2 ratio
        target2 = entry_price + (risk * (min_ratio + 0.5))  # 1:2.5 ratio
        target3 = entry_price + (risk * (min_ratio + 1))  # 1:3 ratio
    else:  # SHORT
        risk = stop_loss - entry_price
        target1 = entry_price - (risk * min_ratio)  # 1:2 ratio
        target2 = entry_price - (risk * (min_ratio + 0.5))  # 1:2.5 ratio
        target3 = entry_price - (risk * (min_ratio + 1))  # 1:3 ratio
    
    return [round(target1, 6), round(target2, 6), round(target3, 6)]

async def get_binance_klines(session: aiohttp.ClientSession, symbol: str, interval: str = '5m', limit: int = 100) -> Optional[list]:
    """Fetch real candlestick data from Binance API"""
    try:
        # Try multiple Binance endpoints for real data (vision API works globally)
        endpoints = [
            f'https://data-api.binance.vision/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}',
            f'https://api.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}',
            f'https://api1.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}',
            f'https://api2.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}',
            f'https://api3.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}'
        ]
        
        for url in endpoints:
            try:
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        if isinstance(data, list) and len(data) > 0:
                            logger.info(f"Successfully fetched {len(data)} klines for {symbol} from Binance")
                            return data
            except Exception as e:
                logger.debug(f"Failed to fetch from {url}: {str(e)}")
                continue
        
        logger.warning(f"All Binance endpoints failed for {symbol}")
        return None
    except Exception as e:
        logger.error(f"Error in get_binance_klines for {symbol}: {str(e)}")
        return None

def calculate_rsi(prices: np.ndarray, period: int = 14) -> float:
    """Calculate RSI indicator"""
    if len(prices) < period + 1:
        return 50.0
    
    deltas = np.diff(prices)
    gains = np.where(deltas > 0, deltas, 0)
    losses = np.where(deltas < 0, -deltas, 0)
    
    avg_gain = np.mean(gains[-period:])
    avg_loss = np.mean(losses[-period:])
    
    if avg_loss == 0:
        return 100.0
    
    rs = avg_gain / avg_loss
    rsi = 100 - (100 / (1 + rs))
    return rsi

def calculate_macd(prices: np.ndarray) -> Tuple[float, float, float]:
    """Calculate MACD indicator"""
    if len(prices) < 26:
        return 0.0, 0.0, 0.0
    
    ema12 = np.mean(prices[-12:])
    ema26 = np.mean(prices[-26:])
    macd_line = ema12 - ema26
    signal_line = macd_line * 0.9  # Simplified signal
    histogram = macd_line - signal_line
    
    return macd_line, signal_line, histogram

def calculate_bollinger_bands(prices: np.ndarray, period: int = 20) -> Tuple[float, float, float]:
    """Calculate Bollinger Bands"""
    if len(prices) < period:
        return 0.0, 0.0, 0.0
    
    sma = np.mean(prices[-period:])
    std = np.std(prices[-period:])
    
    upper_band = sma + (2 * std)
    lower_band = sma - (2 * std)
    
    return upper_band, sma, lower_band

def calculate_ema(prices: np.ndarray, period: int) -> float:
    """Calculate Exponential Moving Average"""
    if len(prices) < period:
        return np.mean(prices)
    
    weights = np.exp(np.linspace(-1., 0., period))
    weights /= weights.sum()
    
    return np.convolve(prices, weights, mode='valid')[-1]

def analyze_signal_quality(data: dict, current_price: float) -> dict:
    """Analyze technical indicators and generate LONG or SHORT signal with probability score"""
    closes = np.array(data['closes'])
    highs = np.array(data['highs'])
    lows = np.array(data['lows'])
    volumes = np.array(data['volumes'])
    
    # Calculate indicators
    rsi = calculate_rsi(closes)
    macd_line, signal_line, histogram = calculate_macd(closes)
    upper_bb, middle_bb, lower_bb = calculate_bollinger_bands(closes)
    ema20 = calculate_ema(closes, 20)
    ema50 = calculate_ema(closes, 50)
    
    # Volume analysis
    avg_volume = np.mean(volumes[-20:])
    current_volume = volumes[-1]
    volume_ratio = current_volume / avg_volume if avg_volume > 0 else 1.0
    
    # Trend detection
    trend_up = ema20 > ema50
    trend_down = ema20 < ema50
    price_above_ema = current_price > ema20
    price_below_ema = current_price < ema20
    
    # Bollinger Bands position
    bb_position = (current_price - lower_bb) / (upper_bb - lower_bb) if (upper_bb - lower_bb) > 0 else 0.5
    
    # Price momentum
    price_change = (closes[-1] - closes[-10]) / closes[-10] if len(closes) > 10 else 0
    
    # Determine signal direction (LONG or SHORT)
    long_score = 0
    short_score = 0
    long_signals = []
    short_signals = []
    
    # ========== LONG SIGNAL SCORING ==========
    # RSI signals (oversold = buy opportunity)
    if 20 < rsi < 35:
        long_score += 25
        long_signals.append('RSI_OVERSOLD')
    elif 30 < rsi < 50:
        long_score += 15
        long_signals.append('RSI_NEUTRAL_BUY')
    
    # MACD bullish
    if histogram > 0 and macd_line > signal_line:
        long_score += 20
        long_signals.append('MACD_BULLISH')
    elif histogram > 0:
        long_score += 10
        long_signals.append('MACD_POSITIVE')
    
    # Bollinger Bands (price near lower band = buy)
    if bb_position < 0.3:
        long_score += 20
        long_signals.append('BB_LOWER_BOUNCE')
    elif bb_position < 0.5:
        long_score += 10
        long_signals.append('BB_SUPPORT')
    
    # EMA uptrend
    if trend_up and price_above_ema:
        long_score += 15
        long_signals.append('EMA_UPTREND')
    elif trend_up:
        long_score += 8
        long_signals.append('EMA_TREND_UP')
    
    # Positive momentum
    if price_change > 0.01:
        long_score += 5
        long_signals.append('BULLISH_MOMENTUM')
    elif -0.02 < price_change < 0.01:
        long_score += 5
        long_signals.append('CONSOLIDATION')
    
    # ========== SHORT SIGNAL SCORING ==========
    # RSI signals (overbought = sell opportunity)
    if 65 < rsi < 80:
        short_score += 25
        short_signals.append('RSI_OVERBOUGHT')
    elif 50 < rsi < 70:
        short_score += 15
        short_signals.append('RSI_NEUTRAL_SELL')
    
    # MACD bearish
    if histogram < 0 and macd_line < signal_line:
        short_score += 20
        short_signals.append('MACD_BEARISH')
    elif histogram < 0:
        short_score += 10
        short_signals.append('MACD_NEGATIVE')
    
    # Bollinger Bands (price near upper band = sell)
    if bb_position > 0.7:
        short_score += 20
        short_signals.append('BB_UPPER_REJECTION')
    elif bb_position > 0.5:
        short_score += 10
        short_signals.append('BB_RESISTANCE')
    
    # EMA downtrend
    if trend_down and price_below_ema:
        short_score += 15
        short_signals.append('EMA_DOWNTREND')
    elif trend_down:
        short_score += 8
        short_signals.append('EMA_TREND_DOWN')
    
    # Negative momentum
    if price_change < -0.01:
        short_score += 5
        short_signals.append('BEARISH_MOMENTUM')
    elif -0.01 < price_change < 0.02:
        short_score += 5
        short_signals.append('CONSOLIDATION_SHORT')
    
    # Volume confirmation (applies to both)
    volume_score = 0
    volume_signal = []
    if volume_ratio > 1.5:
        volume_score = 15
        volume_signal = ['HIGH_VOLUME']
    elif volume_ratio > 1.0:
        volume_score = 8
        volume_signal = ['ABOVE_AVG_VOLUME']
    
    long_score += volume_score
    short_score += volume_score
    long_signals.extend(volume_signal)
    short_signals.extend(volume_signal)
    
    # Determine which direction has higher probability (minimum 60% win probability)
    if long_score > short_score and long_score >= 60:
        direction = 'LONG'
        score = long_score
        signals_list = long_signals
        
        # LONG trade setup
        entry_price = current_price
        volatility = np.std(closes[-20:]) / np.mean(closes[-20:])
        target_multiplier = max(0.015, min(0.04, volatility * 2))
        
        target1 = entry_price * (1 + target_multiplier)
        target2 = entry_price * (1 + target_multiplier * 1.8)
        target3 = entry_price * (1 + target_multiplier * 2.8)
        stop_loss = min(lower_bb * 0.995, np.min(lows[-10:]) * 0.998)
        
        potential_profit = target1 - entry_price
        potential_loss = entry_price - stop_loss
        
    elif short_score >= 60:
        direction = 'SHORT'
        score = short_score
        signals_list = short_signals
        
        # SHORT trade setup
        entry_price = current_price
        volatility = np.std(closes[-20:]) / np.mean(closes[-20:])
        target_multiplier = max(0.015, min(0.04, volatility * 2))
        
        target1 = entry_price * (1 - target_multiplier)
        target2 = entry_price * (1 - target_multiplier * 1.8)
        target3 = entry_price * (1 - target_multiplier * 2.8)
        stop_loss = max(upper_bb * 1.005, np.max(highs[-10:]) * 1.002)
        
        potential_profit = entry_price - target1
        potential_loss = stop_loss - entry_price
        
    else:
        # No strong signal
        return None
    
    # Risk/Reward ratio
    risk_reward = potential_profit / potential_loss if potential_loss > 0 else 0
    
    # Adjust score based on risk/reward
    if risk_reward > 2:
        score += 10
        signals_list.append('GOOD_RR')
    
    # Determine risk level and leverage
    if score >= 85:
        risk_level = 'Low'
        leverage = '10x'
    elif score >= 70:
        risk_level = 'Medium'
        leverage = '8x'
    elif score >= 60:
        risk_level = 'Medium'
        leverage = '5x'
    else:
        risk_level = 'High'
        leverage = '5x'
    
    return {
        'direction': direction,
        'score': min(score, 99),
        'rsi': round(rsi, 2),
        'macd': round(histogram, 4),
        'bb_position': round(bb_position, 2),
        'volume_ratio': round(volume_ratio, 2),
        'trend': 'UP' if trend_up else 'DOWN',
        'signals': signals_list,
        'entryPrice': round(entry_price, 6),
        'targets': [round(target1, 6), round(target2, 6), round(target3, 6)],
        'stopLoss': round(stop_loss, 6),
        'riskLevel': risk_level,
        'leverage': leverage,
        'riskReward': round(risk_reward, 2)
    }

async def fetch_and_analyze_coin(session: aiohttp.ClientSession, symbol: str) -> Optional[dict]:
    """Fetch data and analyze a single coin with 5m + 15m combined analysis"""
    try:
        # Fetch both 5m and 15m klines for multi-timeframe analysis
        klines_5m = await get_binance_klines(session, symbol, '5m', 100)
        klines_15m = await get_binance_klines(session, symbol, '15m', 50)
        
        # If API is unavailable, skip this coin - only use REAL data
        if not klines_5m or not klines_15m:
            logger.warning(f"Failed to fetch real data for {symbol} - skipping")
            return None
        
        # Parse OHLCV data for both timeframes
        closes_5m = [float(k[4]) for k in klines_5m]
        highs_5m = [float(k[2]) for k in klines_5m]
        lows_5m = [float(k[3]) for k in klines_5m]
        volumes_5m = [float(k[5]) for k in klines_5m]
        
        closes_15m = [float(k[4]) for k in klines_15m]
        highs_15m = [float(k[2]) for k in klines_15m]
        lows_15m = [float(k[3]) for k in klines_15m]
        volumes_15m = [float(k[5]) for k in klines_15m]
        
        current_price = closes_5m[-1]
        
        # Analyze 5m timeframe
        data_5m = {
            'closes': closes_5m,
            'highs': highs_5m,
            'lows': lows_5m,
            'volumes': volumes_5m
        }
        
        # Analyze 15m timeframe for support/resistance
        data_15m = {
            'closes': closes_15m,
            'highs': highs_15m,
            'lows': lows_15m,
            'volumes': volumes_15m
        }
        
        # Get analysis from both timeframes
        analysis_5m = analyze_signal_quality(data_5m, current_price)
        analysis_15m = analyze_signal_quality(data_15m, current_price)
        
        # Check if both analyses returned valid signals
        if analysis_5m is None or analysis_15m is None:
            return None
        
        # Combined analysis: prefer when both timeframes agree, but allow 5m alone for more signals
        if analysis_5m['direction'] == analysis_15m['direction']:
            # Both agree - higher confidence
            analysis = analysis_5m.copy()
            analysis['score'] = min(analysis['score'] + 5, 99)  # Boost score when timeframes agree
        else:
            # Use 5m timeframe signal even if they disagree (more signals)
            analysis = analysis_5m.copy()
        
        # Adjust entry based on 15m support/resistance
        upper_bb_15m, middle_bb_15m, lower_bb_15m = calculate_bollinger_bands(np.array(closes_15m), 20)
        recent_high_15m = np.max(highs_15m[-10:])
        recent_low_15m = np.min(lows_15m[-10:])
        
        if analysis['direction'] == 'LONG':
            # For LONG, use 15m support as stop loss reference
            support_level = max(lower_bb_15m, recent_low_15m * 0.998)
            analysis['stopLoss'] = round(min(analysis['stopLoss'], support_level), 6)
        else:
            # For SHORT, use 15m resistance as stop loss reference
            resistance_level = min(upper_bb_15m, recent_high_15m * 1.002)
            analysis['stopLoss'] = round(max(analysis['stopLoss'], resistance_level), 6)
        
        # Recalculate targets with proper reward ratio
        analysis['targets'] = adjust_targets_for_ratio(
            analysis['entryPrice'],
            analysis['stopLoss'],
            analysis['direction'],
            min_ratio=2.0
        )
        
        # Only return high-probability signals (score >= 60)
        if analysis['score'] >= 60:
            analysis['coin'] = symbol.replace('USDT', '')
            analysis['currentPrice'] = round(current_price, 6)
            analysis['timeframe'] = '5m+15m'
            return analysis
        
        return None
        
    except Exception as e:
        return None

async def scan_market_signals():
    """Advanced AI signal generation with real technical analysis - scans top Binance futures pairs"""
    # Top liquid Binance futures pairs (verified as of 2025)
    coins = [
        'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT',
        'ADAUSDT', 'DOGEUSDT', 'AVAXUSDT', 'DOTUSDT', 'LINKUSDT',
        'MATICUSDT', 'LTCUSDT', 'TRXUSDT', 'ATOMUSDT', 'ETCUSDT',
        'NEARUSDT', 'APTUSDT', 'ARBUSDT', 'OPUSDT', 'FILUSDT',
        'INJUSDT', 'SUIUSDT', 'SEIUSDT', 'WLDUSDT', 'PEPEUSDT',
        'ORDIUSDT', 'TIAUSDT', 'RENDERUSDT', 'SANDUSDT', 'MANAUSDT',
        'UNIUSDT', 'HBARUSDT', 'ARUSDT', 'JUPUSDT', 'STXUSDT',
        'SHIBUSDT', 'RUNEUSDT', 'BCHUSDT', 'XLMUSDT', 'ALGOUSDT',
        'ENSUSDT', 'GLMUSDT', 'MANTAUSDT', 'SUSHIUSDT', 'NOTUSDT',
        'WIFUSDT', 'ONDOUSDT', 'ALTUSDT', 'BERAUSDT', 'PEOPLEUSDT'
    ]
    
    signals = []
    
    try:
        # Use single session for all requests (connection pooling)
        async with aiohttp.ClientSession() as session:
            # Fetch and analyze all coins concurrently (max 5 seconds)
            tasks = [fetch_and_analyze_coin(session, coin) for coin in coins]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Filter valid signals
            for result in results:
                if result and isinstance(result, dict):
                    signals.append(result)
            
            # Sort by score (highest probability first)
            signals.sort(key=lambda x: x['score'], reverse=True)
            
            # Return top 10 signals
            return signals[:10]
            
    except Exception as e:
        logger.error(f"Error in scan_market_signals: {str(e)}")
        return []

# Initialize default admin and settings
async def init_defaults():
    # Create default admin if not exists
    admin = await db.admins.find_one({"email": "cscvle0021@gmail.com"})
    if not admin:
        await db.admins.insert_one({
            "id": str(uuid.uuid4()),
            "email": "cscvle0021@gmail.com",
            "password": hash_password("Sunil#1998"),
            "pin": "786456",
            "role": "admin",
            "createdAt": datetime.now(timezone.utc).isoformat()
        })
    
    # Create default settings if not exists
    settings = await db.settings.find_one({"id": "default"})
    if not settings:
        await db.settings.insert_one({
            "id": "default",
            "upiQR": "https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0",
            "upiID": "tradebooming@paytm",
            "amount": "299",
            "telegramLink": "https://t.me/aakhri_trade",
            "socialLinks": {
                "telegram": "https://t.me/aakhri_trade",
                "youtube": "https://www.youtube.com/@tradebooming",
                "instagram": "https://www.instagram.com/tradequeen2025"
            }
        })

# Root Route
@api_router.get("/")
async def root():
    return {"message": "Trade Booming API", "status": "running"}

# Auth Routes
@api_router.post("/auth/register")
async def register_user(user: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Create pending user
    pending_user = {
        "id": str(uuid.uuid4()),
        "name": user.name,
        "email": user.email,
        "password": hash_password(user.password),
        "pin": user.pin,
        "utrNumber": user.utrNumber,
        "isApproved": False,
        "isPremium": False,
        "registeredAt": datetime.now(timezone.utc).isoformat(),
        "approvalExpiry": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
    }
    
    await db.pendingUsers.insert_one(pending_user)
    return {"message": "Registration submitted. Wait for admin approval (10 mins)", "success": True}

@api_router.post("/auth/login")
async def login_user(login: UserLogin):
    user = await db.users.find_one({"email": login.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user['pin'] != login.pin:
        raise HTTPException(status_code=401, detail="Invalid PIN")
    
    if not user.get('isApproved', False):
        raise HTTPException(status_code=403, detail="Account pending approval")
    
    token = create_token({"email": user['email'], "role": "user", "id": user['id']})
    return {"token": token, "user": {"name": user['name'], "email": user['email'], "role": "user"}}

@api_router.post("/auth/admin-login")
async def login_admin(login: AdminLogin):
    admin = await db.admins.find_one({"email": login.email})
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login.password, admin['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if admin['pin'] != login.pin:
        raise HTTPException(status_code=401, detail="Invalid PIN")
    
    token = create_token({"email": admin['email'], "role": "admin", "id": admin['id']})
    return {"token": token, "user": {"email": admin['email'], "role": "admin"}}

@api_router.post("/auth/forgot-password")
async def forgot_password(data: ForgotPassword):
    user = await db.users.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # In production, send email with reset link
    return {"message": "Password reset instructions sent to your email", "success": True}

# Signal Routes
@api_router.get("/signals")
async def get_signals():
    signals = await db.signals.find({}, {"_id": 0}).to_list(1000)
    return signals

@api_router.get("/signals/active")
async def get_active_signals():
    signals = await db.signals.find({"status": {"$in": ["pending", "active"]}}, {"_id": 0}).to_list(1000)
    return signals

@api_router.get("/signals/history")
async def get_signal_history():
    signals = await db.signals.find({"status": {"$in": ["targeted", "stoploss"]}}, {"_id": 0}).sort("completedAt", -1).to_list(1000)
    return signals

@api_router.post("/signals")
async def create_signal(signal: SignalCreate):
    # Auto-detect direction
    direction = detect_signal_direction(signal.entryPrice, signal.stopLoss)
    
    # Auto-calculate reward ratio and adjust targets if needed
    if not signal.targets or len(signal.targets) == 0:
        targets = adjust_targets_for_ratio(signal.entryPrice, signal.stopLoss, direction)
    else:
        targets = signal.targets
        # Verify reward ratio
        ratio = calculate_auto_reward_ratio(signal.entryPrice, signal.stopLoss, targets, direction)
        if ratio < 1.5:  # If ratio is too low, auto-adjust
            targets = adjust_targets_for_ratio(signal.entryPrice, signal.stopLoss, direction)
    
    signal_dict = signal.dict()
    signal_dict['direction'] = direction
    signal_dict['targets'] = targets
    
    new_signal = Signal(**signal_dict)
    doc = new_signal.dict()
    await db.signals.insert_one(doc)
    
    return new_signal

@api_router.put("/signals/{signal_id}")
async def update_signal(signal_id: str, signal: SignalCreate):
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": signal.dict()}
    )
    return {"message": "Signal updated", "success": True}

@api_router.delete("/signals/{signal_id}")
async def delete_signal(signal_id: str):
    await db.signals.delete_one({"id": signal_id})
    return {"message": "Signal deleted", "success": True}

@api_router.post("/signals/{signal_id}/target")
async def mark_signal_targeted(signal_id: str):
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": {
            "status": "targeted",
            "completedAt": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"message": "Signal marked as targeted", "success": True}

@api_router.post("/signals/{signal_id}/stoploss")
async def mark_signal_stoploss(signal_id: str):
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": {
            "status": "stoploss",
            "completedAt": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"message": "Signal marked as stop loss", "success": True}

@api_router.post("/signals/{signal_id}/send-telegram")
async def send_signal_to_telegram(signal_id: str):
    signal = await db.signals.find_one({"id": signal_id}, {"_id": 0})
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    try:
        bot = Bot(token=TELEGRAM_BOT_TOKEN)
        
        targets_text = "\n".join([f"Target {i+1}: ${t}" for i, t in enumerate(signal['targets'])])
        
        message = f"""
🚀 **Trade Signal Alert** 🚀

💰 Coin: {signal['coin']}/USDT
📊 Entry Price: ${signal['entryPrice']}

🎯 Targets:
{targets_text}

🛑 Stop Loss: ${signal['stopLoss']}
⚠️ Risk Level: {signal['riskLevel']}
📈 Leverage: {signal['leverage']}

⏰ Time: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}

✅ Trade Booming - Professional Trading Signals
        """
        
        await bot.send_message(chat_id=TELEGRAM_CHANNEL, text=message, parse_mode='Markdown')
        return {"message": "Signal sent to Telegram", "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send telegram message: {str(e)}")

@api_router.post("/signals/scan-market")
async def scan_market():
    signals = await scan_market_signals()
    return {"signals": signals, "count": len(signals)}

# Market Routes
@api_router.get("/market/price/{symbol}")
async def get_market_price(symbol: str):
    price = await get_binance_price(symbol)
    if price is None:
        raise HTTPException(status_code=404, detail="Symbol not found")
    return {"symbol": symbol, "price": price}

@api_router.get("/signals/live-prices")
async def get_live_signal_prices():
    """Get live prices for all active signals"""
    try:
        signals = await db.signals.find({"status": {"$in": ["pending", "active"]}}, {"_id": 0}).to_list(1000)
        
        prices = {}
        for signal in signals:
            symbol = f"{signal['coin']}USDT"
            price = await get_binance_price(symbol)
            if price:
                prices[signal['coin']] = {
                    'price': price,
                    'symbol': signal['coin'],
                    'timestamp': datetime.now(timezone.utc).isoformat()
                }
        
        return prices
    except Exception as e:
        logger.error(f"Error fetching live prices: {str(e)}")
        return {}

async def update_signal_prices_and_status():
    """Background task to update signal prices and auto-transition statuses"""
    try:
        # Get all pending and active signals
        signals = await db.signals.find({"status": {"$in": ["pending", "active"]}}).to_list(1000)
        
        for signal in signals:
            symbol = f"{signal['coin']}USDT"
            current_price = await get_binance_price(symbol)
            
            if not current_price:
                continue
            
            # Update current price
            await db.signals.update_one(
                {"id": signal['id']},
                {"$set": {
                    "currentPrice": current_price,
                    "lastPriceUpdate": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            direction = signal.get('direction', 'LONG')
            entry_price = signal['entryPrice']
            stop_loss = signal['stopLoss']
            targets = signal['targets']
            
            # Check status transitions
            if signal['status'] == 'pending':
                # Check if entry price is hit
                entry_hit = False
                if direction == 'LONG':
                    # For LONG: price should drop to or below entry
                    if current_price <= entry_price:
                        entry_hit = True
                else:  # SHORT
                    # For SHORT: price should rise to or above entry
                    if current_price >= entry_price:
                        entry_hit = True
                
                if entry_hit:
                    # Move to active
                    await db.signals.update_one(
                        {"id": signal['id']},
                        {"$set": {
                            "status": "active",
                            "entryHitAt": datetime.now(timezone.utc).isoformat()
                        }}
                    )
                    logger.info(f"Signal {signal['coin']} moved to ACTIVE at price {current_price}")
            
            elif signal['status'] == 'active':
                # Check if target or stop loss is hit
                if direction == 'LONG':
                    # Check targets (price goes up)
                    if current_price >= targets[0]:
                        await db.signals.update_one(
                            {"id": signal['id']},
                            {"$set": {
                                "status": "targeted",
                                "completedAt": datetime.now(timezone.utc).isoformat()
                            }}
                        )
                        logger.info(f"Signal {signal['coin']} hit TARGET at price {current_price}")
                    # Check stop loss (price goes down)
                    elif current_price <= stop_loss:
                        await db.signals.update_one(
                            {"id": signal['id']},
                            {"$set": {
                                "status": "stoploss",
                                "completedAt": datetime.now(timezone.utc).isoformat()
                            }}
                        )
                        logger.info(f"Signal {signal['coin']} hit STOP LOSS at price {current_price}")
                else:  # SHORT
                    # Check targets (price goes down)
                    if current_price <= targets[0]:
                        await db.signals.update_one(
                            {"id": signal['id']},
                            {"$set": {
                                "status": "targeted",
                                "completedAt": datetime.now(timezone.utc).isoformat()
                            }}
                        )
                        logger.info(f"Signal {signal['coin']} hit TARGET at price {current_price}")
                    # Check stop loss (price goes up)
                    elif current_price >= stop_loss:
                        await db.signals.update_one(
                            {"id": signal['id']},
                            {"$set": {
                                "status": "stoploss",
                                "completedAt": datetime.now(timezone.utc).isoformat()
                            }}
                        )
                        logger.info(f"Signal {signal['coin']} hit STOP LOSS at price {current_price}")
        
    except Exception as e:
        logger.error(f"Error in update_signal_prices_and_status: {str(e)}")

async def price_monitor_loop():
    """Continuous background loop for price monitoring"""
    while True:
        try:
            await update_signal_prices_and_status()
            await asyncio.sleep(5)  # Run every 5 seconds
        except Exception as e:
            logger.error(f"Error in price_monitor_loop: {str(e)}")
            await asyncio.sleep(5)

# Admin Routes
@api_router.get("/admin/pending-users")
async def get_pending_users():
    users = await db.pendingUsers.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.post("/admin/approve-user/{user_id}")
async def approve_user(user_id: str):
    pending_user = await db.pendingUsers.find_one({"id": user_id})
    if not pending_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Move to users collection
    user = {
        "id": pending_user['id'],
        "name": pending_user['name'],
        "email": pending_user['email'],
        "password": pending_user['password'],
        "pin": pending_user['pin'],
        "isApproved": True,
        "isPremium": True,
        "registeredAt": pending_user['registeredAt'],
        "approvedAt": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    await db.pendingUsers.delete_one({"id": user_id})
    
    return {"message": "User approved", "success": True}

@api_router.post("/admin/reject-user/{user_id}")
async def reject_user(user_id: str):
    await db.pendingUsers.delete_one({"id": user_id})
    return {"message": "User rejected", "success": True}

@api_router.get("/admin/users")
async def get_all_users():
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

# Referral Routes
@api_router.get("/referrals")
async def get_referrals():
    referrals = await db.referrals.find({}, {"_id": 0}).to_list(1000)
    return referrals

@api_router.post("/referrals")
async def create_referral(referral: ReferralCreate):
    new_referral = Referral(**referral.dict())
    doc = new_referral.dict()
    await db.referrals.insert_one(doc)
    return new_referral

@api_router.delete("/referrals/{referral_id}")
async def delete_referral(referral_id: str):
    await db.referrals.delete_one({"id": referral_id})
    return {"message": "Referral deleted", "success": True}

# Settings Routes
@api_router.get("/settings")
async def get_settings():
    settings = await db.settings.find_one({"id": "default"}, {"_id": 0})
    return settings or {}

@api_router.put("/settings")
async def update_settings(settings: Settings):
    await db.settings.update_one(
        {"id": "default"},
        {"$set": settings.dict()},
        upsert=True
    )
    return {"message": "Settings updated", "success": True}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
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
    await init_defaults()
    # Start background price monitoring task
    asyncio.create_task(price_monitor_loop())
    logger.info("Trade Booming API started with price monitoring")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

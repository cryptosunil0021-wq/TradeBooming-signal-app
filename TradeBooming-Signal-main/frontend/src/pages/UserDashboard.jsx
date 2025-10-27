import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { Copy, LogOut, TrendingUp, Target, AlertTriangle, ExternalLink } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UserDashboard = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [activeSignals, setActiveSignals] = useState([]);
  const [signalHistory, setSignalHistory] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [livePrices, setLivePrices] = useState({});
  const [filterCoin, setFilterCoin] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const name = localStorage.getItem('userName');
    setUserName(name || 'User');
    fetchData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Live price updates every 5 seconds
  useEffect(() => {
    fetchLivePrices();
    const priceInterval = setInterval(fetchLivePrices, 5000);
    return () => clearInterval(priceInterval);
  }, []);

  const fetchData = async () => {
    try {
      const [signalsRes, historyRes, referralsRes] = await Promise.all([
        axios.get(`${API}/signals/active`),
        axios.get(`${API}/signals/history`),
        axios.get(`${API}/referrals`)
      ]);

      setActiveSignals(signalsRes.data);
      setSignalHistory(historyRes.data);
      setReferrals(referralsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLivePrices = async () => {
    try {
      const response = await axios.get(`${API}/signals/live-prices`);
      setLivePrices(response.data);
    } catch (error) {
      console.error('Failed to fetch live prices:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const copySignal = (signal) => {
    const text = `
🚀 ${signal.coin}/USDT Signal

📊 Entry: $${signal.entryPrice}
🎯 Targets: ${signal.targets.map((t, i) => `T${i+1}: $${t}`).join(', ')}
🛑 Stop Loss: $${signal.stopLoss}
⚠️ Risk: ${signal.riskLevel}
📈 Leverage: ${signal.leverage}
    `.trim();

    navigator.clipboard.writeText(text);
    toast.success('Signal copied to clipboard!');
  };

  const openLiveChart = (coin) => {
    window.open(`https://www.binance.com/en/trade/${coin}_USDT`, '_blank');
  };

  const filteredHistory = signalHistory.filter(signal => {
    if (filterCoin !== 'all' && signal.coin !== filterCoin) return false;
    if (filterStatus !== 'all' && signal.status !== filterStatus) return false;
    return true;
  });

  const uniqueCoins = [...new Set(signalHistory.map(s => s.coin))];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-effect py-4 px-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img
              src="https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0"
              alt="Logo"
              className="w-10 h-10 rounded-full"
            />
            <h1 className="text-2xl font-bold gradient-text" data-testid="dashboard-header-title">Trade Booming</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-300" data-testid="user-name">Welcome, {userName}</span>
            <Button
              data-testid="logout-btn"
              onClick={handleLogout}
              variant="outline"
              className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Marquee Warning */}
      <div className="bg-yellow-900/30 border-y border-yellow-700/50 py-2 overflow-hidden">
        <div className="marquee">
          <div className="marquee-content text-yellow-300 text-sm">
            Please verify on your own before investing based on our prediction. We are not responsible for any losses. &nbsp;&nbsp;&nbsp; हमारे पूर्वानुमानों/संकेतों के आधार पर निवेश करने से पहले, कृपया स्वयं सत्यापन अवश्य कर लें। किसी भी तरह के नुकसान की जिम्मेदारी हमारी नहीं होगी। &nbsp;&nbsp;&nbsp; Thanks/धन्यवाद! &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
            Please verify on your own before investing based on our prediction. We are not responsible for any losses. &nbsp;&nbsp;&nbsp; हमारे पूर्वानुमानों/संकेतों के आधार पर निवेश करने से पहले, कृपया स्वयं सत्यापन अवश्य कर लें। किसी भी तरह के नुकसान की जिम्मेदारी हमारी नहीं होगी। &nbsp;&nbsp;&nbsp; Thanks/धन्यवाद!
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Referral Links */}
        {referrals.length > 0 && (
          <div className="mb-8 grid md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="referral-section">
            {referrals.map((ref) => (
              <a
                key={ref.id}
                href={ref.link}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`referral-link-${ref.id}`}
                className="glass-effect p-4 rounded-lg hover-card flex items-center justify-between"
              >
                <div>
                  <h3 className="font-semibold text-blue-400">{ref.title}</h3>
                  <p className="text-xs text-slate-400">Click to open</p>
                </div>
                <ExternalLink className="w-5 h-5 text-blue-400" />
              </a>
            ))}
          </div>
        )}

        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="active" data-testid="tab-active-signals">Active Signals</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-signal-history">Signal History</TabsTrigger>
          </TabsList>

          <TabsContent value="active" data-testid="active-signals-content">
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
                  <p className="text-slate-400 mt-4">Loading signals...</p>
                </div>
              ) : activeSignals.length === 0 ? (
                <Card className="glass-effect border-slate-700">
                  <CardContent className="py-12 text-center">
                    <TrendingUp className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No active signals at the moment</p>
                  </CardContent>
                </Card>
              ) : (
                activeSignals.map((signal) => (
                  <Card
                    key={signal.id}
                    data-testid={`active-signal-${signal.id}`}
                    className="glass-effect border-slate-700 hover-card"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <CardTitle className="text-2xl gradient-text" data-testid={`signal-coin-${signal.id}`}>
                              {signal.coin}/USDT
                            </CardTitle>
                            {signal.direction && (
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                signal.direction === 'LONG' 
                                  ? 'bg-green-600/20 text-green-400 border border-green-500' 
                                  : 'bg-red-600/20 text-red-400 border border-red-500'
                              }`} data-testid={`signal-direction-${signal.id}`}>
                                {signal.direction === 'LONG' ? '🚀 LONG' : '📉 SHORT'}
                              </span>
                            )}
                          </div>
                          {/* Status Indicator */}
                          <div className="flex items-center gap-2 mt-2">
                            <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                              signal.status === 'pending' 
                                ? 'bg-yellow-600/20 text-yellow-400 border border-yellow-500' 
                                : signal.status === 'active'
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-500'
                                : signal.status === 'targeted'
                                ? 'bg-green-600/20 text-green-400 border border-green-500'
                                : 'bg-red-600/20 text-red-400 border border-red-500'
                            }`} data-testid={`signal-status-${signal.id}`}>
                              <span className={`w-2 h-2 rounded-full animate-pulse ${
                                signal.status === 'pending' ? 'bg-yellow-400' :
                                signal.status === 'active' ? 'bg-blue-400' :
                                signal.status === 'targeted' ? 'bg-green-400' : 'bg-red-400'
                              }`}></span>
                              {signal.status === 'pending' && '⏳ Pending Entry'}
                              {signal.status === 'active' && '✅ Active Trade'}
                              {signal.status === 'targeted' && '🎯 Target Hit'}
                              {signal.status === 'stoploss' && '🛑 Stop Loss Hit'}
                            </div>
                          </div>
                          
                          {/* Live Price Display */}
                          {livePrices[signal.coin] && (
                            <div className="mt-3 bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/30 rounded-lg px-3 py-2">
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="text-xs text-blue-300">Live Market Price</p>
                                  <p className="text-xl font-bold text-blue-400" data-testid={`signal-live-price-${signal.id}`}>
                                    ${typeof livePrices[signal.coin].price === 'number' 
                                      ? livePrices[signal.coin].price.toFixed(6) 
                                      : livePrices[signal.coin].price}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs text-slate-400">vs Entry</p>
                                  <p className={`text-sm font-bold ${
                                    livePrices[signal.coin].price > signal.entryPrice 
                                      ? 'text-green-400' 
                                      : 'text-red-400'
                                  }`}>
                                    {((livePrices[signal.coin].price - signal.entryPrice) / signal.entryPrice * 100).toFixed(2)}%
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            data-testid={`copy-signal-${signal.id}`}
                            onClick={() => copySignal(signal)}
                            className="border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-white"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            data-testid={`view-chart-${signal.id}`}
                            onClick={() => openLiveChart(signal.coin)}
                            className="border-purple-500 text-purple-400 hover:bg-purple-500 hover:text-white"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-slate-500">Entry Price</p>
                          <p className="text-lg font-semibold text-green-400" data-testid={`signal-entry-${signal.id}`}>
                            ${signal.entryPrice}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Stop Loss</p>
                          <p className="text-lg font-semibold text-red-400" data-testid={`signal-sl-${signal.id}`}>
                            ${signal.stopLoss}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500 mb-2">Targets</p>
                        <div className="grid grid-cols-3 gap-2">
                          {signal.targets.map((target, idx) => (
                            <div
                              key={idx}
                              data-testid={`signal-target-${signal.id}-${idx}`}
                              className="bg-slate-800 p-2 rounded-lg text-center"
                            >
                              <p className="text-xs text-slate-400">T{idx + 1}</p>
                              <p className="font-semibold text-blue-400">${target}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <div className="flex gap-4">
                          <div>
                            <p className="text-xs text-slate-500">Risk Level</p>
                            <p className={`font-semibold ${
                              signal.riskLevel === 'Low' ? 'text-green-400' :
                              signal.riskLevel === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                            }`} data-testid={`signal-risk-${signal.id}`}>
                              {signal.riskLevel}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Leverage</p>
                            <p className="font-semibold text-purple-400" data-testid={`signal-leverage-${signal.id}`}>
                              {signal.leverage}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" data-testid="signal-history-content">
            {/* Filters */}
            <div className="flex gap-4 mb-6">
              <Select value={filterCoin} onValueChange={setFilterCoin}>
                <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700" data-testid="filter-coin">
                  <SelectValue placeholder="Filter by coin" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">All Coins</SelectItem>
                  {uniqueCoins.map(coin => (
                    <SelectItem key={coin} value={coin}>{coin}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700" data-testid="filter-status">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="targeted">Targeted</SelectItem>
                  <SelectItem value="stoploss">Stop Loss</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              {filteredHistory.length === 0 ? (
                <Card className="glass-effect border-slate-700">
                  <CardContent className="py-12 text-center">
                    <p className="text-slate-400">No history signals found</p>
                  </CardContent>
                </Card>
              ) : (
                filteredHistory.map((signal) => (
                  <Card
                    key={signal.id}
                    data-testid={`history-signal-${signal.id}`}
                    className="glass-effect border-slate-700"
                  >
                    <CardContent className="py-4">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold gradient-text">{signal.coin}/USDT</h3>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2 text-sm">
                            <div>
                              <p className="text-slate-500">Entry</p>
                              <p className="font-semibold text-green-400">${signal.entryPrice}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Stop Loss</p>
                              <p className="font-semibold text-red-400">${signal.stopLoss}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Risk</p>
                              <p className="font-semibold">{signal.riskLevel}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Leverage</p>
                              <p className="font-semibold">{signal.leverage}</p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                            signal.status === 'targeted' 
                              ? 'bg-green-900/30 text-green-400 border border-green-500'
                              : 'bg-red-900/30 text-red-400 border border-red-500'
                          }`} data-testid={`history-status-${signal.id}`}>
                            {signal.status === 'targeted' ? '✅ Targeted' : '❌ Stop Loss'}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default UserDashboard;

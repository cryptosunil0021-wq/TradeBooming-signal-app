import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  LogOut, Plus, Edit, Trash2, Send, Target, AlertTriangle, 
  Users, Settings, TrendingUp, RefreshCw, CheckCircle, XCircle,
  ExternalLink, Scan
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [signals, setSignals] = useState([]);
  const [signalHistory, setSignalHistory] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [settings, setSettings] = useState(null);
  const [scannedSignals, setScannedSignals] = useState([]);
  const [livePrices, setLivePrices] = useState({});
  const [showSignalDialog, setShowSignalDialog] = useState(false);
  const [showScanDialog, setShowScanDialog] = useState(false);
  const [showReferralDialog, setShowReferralDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [editingSignal, setEditingSignal] = useState(null);
  const [filterCoin, setFilterCoin] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [signalForm, setSignalForm] = useState({
    coin: '',
    entryPrice: '',
    targets: ['', '', ''],
    stopLoss: '',
    riskLevel: 'Medium',
    leverage: '10x'
  });
  const [referralForm, setReferralForm] = useState({ title: '', link: '' });

  useEffect(() => {
    fetchData();
    // Live price updates every 5 seconds
    fetchLivePrices();
    const priceInterval = setInterval(fetchLivePrices, 5000);
    return () => clearInterval(priceInterval);
  }, []);

  const fetchLivePrices = async () => {
    try {
      const response = await axios.get(`${API}/signals/live-prices`);
      setLivePrices(response.data);
    } catch (error) {
      console.error('Failed to fetch live prices:', error);
    }
  };

  const fetchData = async () => {
    try {
      const [signalsRes, historyRes, pendingRes, usersRes, referralsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/signals/active`),
        axios.get(`${API}/signals/history`),
        axios.get(`${API}/admin/pending-users`),
        axios.get(`${API}/admin/users`),
        axios.get(`${API}/referrals`),
        axios.get(`${API}/settings`)
      ]);

      setSignals(signalsRes.data);
      setSignalHistory(historyRes.data);
      setPendingUsers(pendingRes.data);
      setAllUsers(usersRes.data);
      setReferrals(referralsRes.data);
      setSettings(settingsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleScanMarket = async () => {
    setScanning(true);
    try {
      const response = await axios.post(`${API}/signals/scan-market`);
      setScannedSignals(response.data.signals);
      setShowScanDialog(true);
      toast.success(`Found ${response.data.count} potential signals!`);
    } catch (error) {
      toast.error('Failed to scan market');
    } finally {
      setScanning(false);
    }
  };

  const handleAddScannedSignal = async (scannedSignal) => {
    try {
      await axios.post(`${API}/signals`, {
        coin: scannedSignal.coin,
        entryPrice: scannedSignal.entryPrice,
        targets: scannedSignal.targets,
        stopLoss: scannedSignal.stopLoss,
        riskLevel: scannedSignal.riskLevel,
        leverage: scannedSignal.leverage
      });
      toast.success('Signal added successfully!');
      fetchData();
      // Remove from scanned list
      setScannedSignals(scannedSignals.filter(s => s.coin !== scannedSignal.coin));
    } catch (error) {
      toast.error('Failed to add signal');
    }
  };

  const handleCreateSignal = async (e) => {
    e.preventDefault();
    try {
      const targets = signalForm.targets.filter(t => t !== '').map(t => parseFloat(t));
      
      if (editingSignal) {
        await axios.put(`${API}/signals/${editingSignal}`, {
          ...signalForm,
          entryPrice: parseFloat(signalForm.entryPrice),
          stopLoss: parseFloat(signalForm.stopLoss),
          targets
        });
        toast.success('Signal updated successfully!');
      } else {
        await axios.post(`${API}/signals`, {
          ...signalForm,
          entryPrice: parseFloat(signalForm.entryPrice),
          stopLoss: parseFloat(signalForm.stopLoss),
          targets
        });
        toast.success('Signal created successfully!');
      }
      
      setShowSignalDialog(false);
      setEditingSignal(null);
      resetSignalForm();
      fetchData();
    } catch (error) {
      toast.error('Failed to save signal');
    }
  };

  const handleEditSignal = (signal) => {
    setEditingSignal(signal.id);
    setSignalForm({
      coin: signal.coin,
      entryPrice: signal.entryPrice.toString(),
      targets: [...signal.targets.map(t => t.toString()), '', ''].slice(0, 3),
      stopLoss: signal.stopLoss.toString(),
      riskLevel: signal.riskLevel,
      leverage: signal.leverage
    });
    setShowSignalDialog(true);
  };

  const handleDeleteSignal = async (signalId) => {
    if (!window.confirm('Are you sure you want to delete this signal?')) return;
    
    try {
      await axios.delete(`${API}/signals/${signalId}`);
      toast.success('Signal deleted!');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete signal');
    }
  };

  const handleMarkTarget = async (signalId) => {
    try {
      await axios.post(`${API}/signals/${signalId}/target`);
      toast.success('Signal marked as targeted!');
      fetchData();
    } catch (error) {
      toast.error('Failed to mark as targeted');
    }
  };

  const handleMarkStopLoss = async (signalId) => {
    try {
      await axios.post(`${API}/signals/${signalId}/stoploss`);
      toast.success('Signal marked as stop loss!');
      fetchData();
    } catch (error) {
      toast.error('Failed to mark as stop loss');
    }
  };

  const handleSendToTelegram = async (signalId) => {
    try {
      await axios.post(`${API}/signals/${signalId}/send-telegram`);
      toast.success('Signal sent to Telegram!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send to Telegram');
    }
  };

  const handleDeleteHistorySignal = async (signalId) => {
    if (!window.confirm('Are you sure you want to delete this signal from history?')) return;
    
    try {
      await axios.delete(`${API}/signals/${signalId}`);
      toast.success('Signal deleted from history!');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete signal');
    }
  };

  // Filter logic for signal history
  const filteredHistory = signalHistory.filter(signal => {
    const coinMatch = filterCoin === 'all' || signal.coin === filterCoin;
    const statusMatch = filterStatus === 'all' || signal.status === filterStatus;
    return coinMatch && statusMatch;
  });

  const uniqueCoins = [...new Set(signalHistory.map(s => s.coin))];


  const handleApproveUser = async (userId) => {
    try {
      await axios.post(`${API}/admin/approve-user/${userId}`);
      toast.success('User approved!');
      fetchData();
    } catch (error) {
      toast.error('Failed to approve user');
    }
  };

  const handleRejectUser = async (userId) => {
    try {
      await axios.post(`${API}/admin/reject-user/${userId}`);
      toast.success('User rejected!');
      fetchData();
    } catch (error) {
      toast.error('Failed to reject user');
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/referrals`, referralForm);
      toast.success('Referral link added!');
      setShowReferralDialog(false);
      setReferralForm({ title: '', link: '' });
      fetchData();
    } catch (error) {
      toast.error('Failed to add referral');
    }
  };

  const handleDeleteReferral = async (referralId) => {
    try {
      await axios.delete(`${API}/referrals/${referralId}`);
      toast.success('Referral deleted!');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete referral');
    }
  };

  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/settings`, settings);
      toast.success('Settings updated!');
      setShowSettingsDialog(false);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const resetSignalForm = () => {
    setSignalForm({
      coin: '',
      entryPrice: '',
      targets: ['', '', ''],
      stopLoss: '',
      riskLevel: 'Medium',
      leverage: '10x'
    });
  };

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
            <h1 className="text-2xl font-bold gradient-text" data-testid="admin-dashboard-title">Trade Booming Admin</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button
              data-testid="admin-settings-btn"
              onClick={() => setShowSettingsDialog(true)}
              variant="outline"
              className="border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-white"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button
              data-testid="admin-logout-btn"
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
        <Tabs defaultValue="signals" className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="signals" data-testid="tab-signals">Signals</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-signal-history">Signal History</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">
              Users {pendingUsers.length > 0 && <span className="ml-2 bg-red-500 text-white px-2 py-0.5 rounded-full text-xs">{pendingUsers.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="referrals" data-testid="tab-referrals">Referrals</TabsTrigger>
          </TabsList>

          {/* Signals Tab */}
          <TabsContent value="signals" data-testid="signals-content">
            <div className="flex gap-4 mb-6">
              <Button
                data-testid="add-signal-btn"
                onClick={() => {
                  resetSignalForm();
                  setEditingSignal(null);
                  setShowSignalDialog(true);
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Signal
              </Button>
              <Button
                data-testid="scan-market-btn"
                onClick={handleScanMarket}
                disabled={scanning}
                className="bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white"
              >
                {scanning ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Scan className="w-4 h-4 mr-2" />}
                {scanning ? 'Scanning...' : 'Scan Market (AI)'}
              </Button>
            </div>

            <div className="space-y-4">
              {signals.length === 0 ? (
                <Card className="glass-effect border-slate-700">
                  <CardContent className="py-12 text-center">
                    <TrendingUp className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No active signals</p>
                  </CardContent>
                </Card>
              ) : (
                signals.map((signal) => (
                  <Card key={signal.id} data-testid={`admin-signal-${signal.id}`} className="glass-effect border-slate-700">
                    <CardContent className="py-4">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-2xl font-bold gradient-text">{signal.coin}/USDT</h3>
                            {signal.direction && (
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                signal.direction === 'LONG' 
                                  ? 'bg-green-600/20 text-green-400 border border-green-500' 
                                  : 'bg-red-600/20 text-red-400 border border-red-500'
                              }`} data-testid={`admin-signal-direction-${signal.id}`}>
                                {signal.direction === 'LONG' ? '🚀 LONG' : '📉 SHORT'}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-400 mb-2">
                            {signal.status === 'pending' ? '⏳ Pending Entry' : '✅ Active'}
                          </p>
                          {livePrices[signal.coin] && (
                            <div className="inline-block bg-blue-900/20 border border-blue-500/30 rounded-lg px-3 py-1 mb-2">
                              <span className="text-xs text-blue-300">Live: </span>
                              <span className="text-sm font-bold text-blue-400" data-testid={`admin-live-price-${signal.id}`}>
                                ${livePrices[signal.coin].price}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            data-testid={`edit-signal-${signal.id}`}
                            onClick={() => handleEditSignal(signal)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            data-testid={`delete-signal-${signal.id}`}
                            onClick={() => handleDeleteSignal(signal.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            data-testid={`telegram-signal-${signal.id}`}
                            onClick={() => handleSendToTelegram(signal.id)}
                            className="bg-blue-500 hover:bg-blue-600"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            data-testid={`target-signal-${signal.id}`}
                            onClick={() => handleMarkTarget(signal.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Target className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            data-testid={`stoploss-signal-${signal.id}`}
                            onClick={() => handleMarkStopLoss(signal.id)}
                            className="bg-orange-600 hover:bg-orange-700"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                        <div>
                          <p className="text-slate-500">Entry</p>
                          <p className="font-semibold text-green-400">${signal.entryPrice}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Targets</p>
                          <p className="font-semibold text-blue-400">{signal.targets.join(', ')}</p>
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
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" data-testid="users-content">
            {pendingUsers.length > 0 && (
              <Card className="glass-effect border-slate-700 mb-6">
                <CardHeader>
                  <CardTitle className="gradient-text">Pending User Approvals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {pendingUsers.map((user) => (
                    <div
                      key={user.id}
                      data-testid={`pending-user-${user.id}`}
                      className="flex justify-between items-center p-4 bg-slate-800 rounded-lg"
                    >
                      <div>
                        <h3 className="font-bold text-lg">{user.name}</h3>
                        <p className="text-sm text-slate-400">{user.email}</p>
                        <p className="text-xs text-slate-500">UTR: {user.utrNumber}</p>
                        <p className="text-xs text-slate-500">Registered: {new Date(user.registeredAt).toLocaleString()}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          data-testid={`approve-user-${user.id}`}
                          onClick={() => handleApproveUser(user.id)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          data-testid={`reject-user-${user.id}`}
                          onClick={() => handleRejectUser(user.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card className="glass-effect border-slate-700">
              <CardHeader>
                <CardTitle className="gradient-text">All Users ({allUsers.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {allUsers.map((user) => (
                    <div
                      key={user.id}
                      data-testid={`user-${user.id}`}
                      className="flex justify-between items-center p-3 bg-slate-800 rounded-lg"
                    >
                      <div>
                        <h3 className="font-semibold">{user.name}</h3>
                        <p className="text-sm text-slate-400">{user.email}</p>
                      </div>
                      <span className="text-xs text-green-400">✓ Active</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>


          {/* Signal History Tab */}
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
                    <TrendingUp className="w-16 h-16 text-slate-600 mx-auto mb-4" />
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
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="text-2xl font-bold gradient-text">{signal.coin}/USDT</h3>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                            <div>
                              <p className="text-slate-500 text-sm">Entry Price</p>
                              <p className="font-semibold text-green-400">${signal.entryPrice}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-sm">Targets</p>
                              <p className="font-semibold text-blue-400">
                                ${signal.targets[0]} - ${signal.targets[signal.targets.length - 1]}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-sm">Stop Loss</p>
                              <p className="font-semibold text-red-400">${signal.stopLoss}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-sm">Risk / Leverage</p>
                              <p className="font-semibold">{signal.riskLevel} / {signal.leverage}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-3">
                          <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                            signal.status === 'targeted' 
                              ? 'bg-green-900/30 text-green-400 border border-green-500'
                              : 'bg-red-900/30 text-red-400 border border-red-500'
                          }`} data-testid={`history-status-${signal.id}`}>
                            {signal.status === 'targeted' ? '✅ Targeted' : '❌ Stop Loss'}
                          </span>
                          <Button
                            size="sm"
                            data-testid={`delete-history-signal-${signal.id}`}
                            onClick={() => handleDeleteHistorySignal(signal.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Referrals Tab */}
          <TabsContent value="referrals" data-testid="referrals-content">
            <Button
              data-testid="add-referral-btn"
              onClick={() => setShowReferralDialog(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white mb-6"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Referral Link
            </Button>

            <div className="grid md:grid-cols-2 gap-4">
              {referrals.map((ref) => (
                <Card key={ref.id} data-testid={`referral-${ref.id}`} className="glass-effect border-slate-700">
                  <CardContent className="py-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{ref.title}</h3>
                        <a
                          href={ref.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-400 hover:text-blue-300 break-all"
                        >
                          {ref.link}
                        </a>
                      </div>
                      <Button
                        size="sm"
                        data-testid={`delete-referral-${ref.id}`}
                        onClick={() => handleDeleteReferral(ref.id)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Signal Dialog */}
      <Dialog open={showSignalDialog} onOpenChange={setShowSignalDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="gradient-text">{editingSignal ? 'Edit Signal' : 'Add New Signal'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSignal} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Coin Symbol</Label>
                <Input
                  data-testid="signal-coin-input"
                  placeholder="BTC, ETH, etc."
                  value={signalForm.coin}
                  onChange={(e) => setSignalForm({ ...signalForm, coin: e.target.value.toUpperCase() })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <Label className="text-slate-300">Entry Price</Label>
                <Input
                  data-testid="signal-entry-input"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={signalForm.entryPrice}
                  onChange={(e) => setSignalForm({ ...signalForm, entryPrice: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-slate-300">Targets</Label>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((idx) => (
                  <Input
                    key={idx}
                    data-testid={`signal-target-${idx}-input`}
                    type="number"
                    step="0.01"
                    placeholder={`Target ${idx + 1}`}
                    value={signalForm.targets[idx]}
                    onChange={(e) => {
                      const newTargets = [...signalForm.targets];
                      newTargets[idx] = e.target.value;
                      setSignalForm({ ...signalForm, targets: newTargets });
                    }}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                ))}
              </div>
            </div>

            <div>
              <Label className="text-slate-300">Stop Loss</Label>
              <Input
                data-testid="signal-stoploss-input"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={signalForm.stopLoss}
                onChange={(e) => setSignalForm({ ...signalForm, stopLoss: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
                required
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Risk Level</Label>
                <Select value={signalForm.riskLevel} onValueChange={(value) => setSignalForm({ ...signalForm, riskLevel: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white" data-testid="signal-risk-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300">Leverage</Label>
                <Select value={signalForm.leverage} onValueChange={(value) => setSignalForm({ ...signalForm, leverage: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white" data-testid="signal-leverage-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="5x">5x</SelectItem>
                    <SelectItem value="10x">10x</SelectItem>
                    <SelectItem value="15x">15x</SelectItem>
                    <SelectItem value="20x">20x</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              type="submit"
              data-testid="signal-submit-btn"
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
            >
              {editingSignal ? 'Update Signal' : 'Create Signal'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Scan Results Dialog */}
      <Dialog open={showScanDialog} onOpenChange={setShowScanDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="gradient-text">AI Scanned Signals ({scannedSignals.length})</DialogTitle>
            <DialogDescription className="text-slate-400">
              Review and add signals to active list
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {scannedSignals.map((signal, idx) => (
              <Card key={idx} className="bg-slate-800 border-slate-700">
                <CardContent className="py-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <h3 className="text-xl font-bold gradient-text">{signal.coin}/USDT</h3>
                        <p className="text-sm text-slate-400">Current Price: ${signal.currentPrice}</p>
                      </div>
                      {signal.direction && (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          signal.direction === 'LONG' 
                            ? 'bg-green-600/20 text-green-400 border border-green-500' 
                            : 'bg-red-600/20 text-red-400 border border-red-500'
                        }`}>
                          {signal.direction === 'LONG' ? '🚀 LONG' : '📉 SHORT'}
                        </span>
                      )}
                      <span className="px-2 py-1 rounded bg-blue-600/20 text-blue-400 text-xs font-semibold">
                        {signal.score}% Win
                      </span>
                    </div>
                    <Button
                      size="sm"
                      data-testid={`add-scanned-${idx}`}
                      onClick={() => handleAddScannedSignal(signal)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add to Active
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
                    <div>
                      <p className="text-slate-500">Entry</p>
                      <p className={`font-semibold ${signal.direction === 'LONG' ? 'text-green-400' : 'text-red-400'}`}>
                        ${signal.entryPrice}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Targets</p>
                      <p className="font-semibold text-blue-400">{signal.targets.join(', ')}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Stop Loss</p>
                      <p className={`font-semibold ${signal.direction === 'LONG' ? 'text-red-400' : 'text-green-400'}`}>
                        ${signal.stopLoss}
                      </p>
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
                  {signal.signals && signal.signals.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-700">
                      <p className="text-xs text-slate-500 mb-1">Technical Signals:</p>
                      <div className="flex flex-wrap gap-1">
                        {signal.signals.map((sig, i) => (
                          <span key={i} className="px-2 py-0.5 bg-slate-700 text-slate-300 text-xs rounded">
                            {sig}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Referral Dialog */}
      <Dialog open={showReferralDialog} onOpenChange={setShowReferralDialog}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="gradient-text">Add Referral Link</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateReferral} className="space-y-4">
            <div>
              <Label className="text-slate-300">Title</Label>
              <Input
                data-testid="referral-title-input"
                placeholder="e.g., Exchange Signup Bonus"
                value={referralForm.title}
                onChange={(e) => setReferralForm({ ...referralForm, title: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
                required
              />
            </div>
            <div>
              <Label className="text-slate-300">Link URL</Label>
              <Input
                data-testid="referral-link-input"
                type="url"
                placeholder="https://..."
                value={referralForm.link}
                onChange={(e) => setReferralForm({ ...referralForm, link: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
                required
              />
            </div>
            <Button
              type="submit"
              data-testid="referral-submit-btn"
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
            >
              Add Referral
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="gradient-text">Platform Settings</DialogTitle>
          </DialogHeader>
          {settings && (
            <form onSubmit={handleUpdateSettings} className="space-y-4">
              <div>
                <Label className="text-slate-300">UPI QR Code URL</Label>
                <Input
                  data-testid="settings-upi-qr-input"
                  value={settings.upiQR}
                  onChange={(e) => setSettings({ ...settings, upiQR: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <Label className="text-slate-300">UPI ID</Label>
                <Input
                  data-testid="settings-upi-id-input"
                  value={settings.upiID}
                  onChange={(e) => setSettings({ ...settings, upiID: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <Label className="text-slate-300">Premium Amount (₹)</Label>
                <Input
                  data-testid="settings-amount-input"
                  value={settings.amount}
                  onChange={(e) => setSettings({ ...settings, amount: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <Label className="text-slate-300">Free Telegram Channel Link</Label>
                <Input
                  data-testid="settings-telegram-input"
                  value={settings.telegramLink}
                  onChange={(e) => setSettings({ ...settings, telegramLink: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <Label className="text-slate-300">Social Media Links</Label>
                <div className="space-y-2">
                  <Input
                    placeholder="Telegram URL"
                    data-testid="settings-social-telegram-input"
                    value={settings.socialLinks?.telegram || ''}
                    onChange={(e) => setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, telegram: e.target.value }
                    })}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                  <Input
                    placeholder="YouTube URL"
                    data-testid="settings-social-youtube-input"
                    value={settings.socialLinks?.youtube || ''}
                    onChange={(e) => setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, youtube: e.target.value }
                    })}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                  <Input
                    placeholder="Instagram URL"
                    data-testid="settings-social-instagram-input"
                    value={settings.socialLinks?.instagram || ''}
                    onChange={(e) => setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, instagram: e.target.value }
                    })}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
              </div>
              <Button
                type="submit"
                data-testid="settings-submit-btn"
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                Update Settings
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;

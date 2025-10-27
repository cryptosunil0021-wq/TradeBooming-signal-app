import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    pin: '',
    utrNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    }
  };

  const handlePaymentClick = () => {
    if (!formData.name || !formData.email || !formData.password || !formData.pin) {
      toast.error('Please fill all basic details first');
      return;
    }
    if (formData.pin.length !== 6) {
      toast.error('PIN must be exactly 6 digits');
      return;
    }
    setShowPayment(true);
  };

  const handlePhonePePayment = () => {
    const upiUrl = `phonepe://pay?pa=${settings?.upiID}&pn=TradeBoom&am=${settings?.amount}&cu=INR`;
    window.location.href = upiUrl;
  };

  const handleGooglePayPayment = () => {
    const upiUrl = `gpay://upi/pay?pa=${settings?.upiID}&pn=TradeBoom&am=${settings?.amount}&cu=INR`;
    window.location.href = upiUrl;
  };

  const copyUpiId = () => {
    navigator.clipboard.writeText(settings?.upiID || '');
    toast.success('UPI ID copied!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.utrNumber) {
      toast.error('Please enter UTR number after payment');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/register`, formData);
      
      if (response.data.success) {
        toast.success('Registration submitted! Wait for admin approval (10 mins)');
        setTimeout(() => {
          navigate('/user-login');
        }, 2000);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-4 text-slate-300 hover:text-white"
          data-testid="back-to-home-btn"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card className="glass-effect border-slate-700 animate-fade-in" data-testid="register-card">
          <CardHeader className="text-center">
            <img
              src="https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0"
              alt="Logo"
              className="w-20 h-20 mx-auto mb-4 rounded-full"
            />
            <CardTitle className="text-3xl gradient-text">User Registration</CardTitle>
            <CardDescription className="text-slate-400">Create your premium trading account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name" className="text-slate-300">Full Name</Label>
                  <Input
                    id="name"
                    data-testid="register-name-input"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-slate-300">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    data-testid="register-email-input"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="password" className="text-slate-300">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    data-testid="register-password-input"
                    placeholder="Create password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="pin" className="text-slate-300">6-Digit PIN</Label>
                  <Input
                    id="pin"
                    type="text"
                    data-testid="register-pin-input"
                    placeholder="6-digit PIN"
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white"
                    maxLength={6}
                    required
                  />
                </div>
              </div>

              <Button
                type="button"
                data-testid="proceed-payment-btn"
                onClick={handlePaymentClick}
                className="w-full bg-green-600 hover:bg-green-700 text-white rounded-full py-6"
              >
                Proceed to Payment (₹{settings?.amount || '299'})
              </Button>

              {showPayment && (
                <div className="space-y-4 p-4 bg-slate-800 rounded-lg border border-slate-700">
                  <h3 className="font-bold text-lg text-center">Complete Payment</h3>
                  
                  <div className="text-center">
                    <img
                      src={settings?.upiQR}
                      alt="UPI QR Code"
                      className="w-48 h-48 mx-auto mb-4 rounded-lg"
                    />
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <p className="text-slate-300">UPI ID: <span className="font-mono text-blue-400">{settings?.upiID}</span></p>
                      <Button size="sm" variant="ghost" onClick={copyUpiId} data-testid="copy-upi-btn">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-xl font-bold text-green-400 mb-4">Amount: ₹{settings?.amount}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      type="button"
                      data-testid="phonepe-pay-btn"
                      onClick={handlePhonePePayment}
                      className="bg-purple-600 hover:bg-purple-700 text-white rounded-full"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Pay with PhonePe
                    </Button>
                    <Button
                      type="button"
                      data-testid="googlepay-pay-btn"
                      onClick={handleGooglePayPayment}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-full"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Pay with Google Pay
                    </Button>
                  </div>

                  <div>
                    <Label htmlFor="utrNumber" className="text-slate-300">UTR Number (After Payment)</Label>
                    <Input
                      id="utrNumber"
                      data-testid="register-utr-input"
                      placeholder="Enter 12-digit UTR number"
                      value={formData.utrNumber}
                      onChange={(e) => setFormData({ ...formData, utrNumber: e.target.value })}
                      className="bg-slate-800 border-slate-700 text-white"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    data-testid="register-submit-btn"
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full py-6"
                    disabled={loading}
                  >
                    {loading ? 'Submitting...' : 'Submit Registration'}
                  </Button>
                </div>
              )}
            </form>

            <div className="mt-6 text-center">
              <a
                href={settings?.telegramLink || 'https://t.me/aakhri_trade'}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="free-telegram-link"
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                Join Free Telegram Channel Instead
              </a>
            </div>

            <div className="mt-4 text-center text-slate-400 text-sm">
              Already have an account?{' '}
              <Link to="/user-login" data-testid="login-link" className="text-blue-400 hover:text-blue-300">
                Login here
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Register;

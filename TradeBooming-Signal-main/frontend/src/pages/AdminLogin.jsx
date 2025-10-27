import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const API = `${BACKEND_URL}/api`;

console.log('🔧 AdminLogin - BACKEND_URL:', BACKEND_URL);
console.log('🔧 AdminLogin - API:', API);

const AdminLogin = ({ setAuth, setRole }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    pin: ''
  });
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    console.log('🔥 handleLogin called directly');
    console.log('🔥 BACKEND_URL:', BACKEND_URL);
    console.log('🔥 API:', API);
    console.log('🔥 Form Data:', formData);
    
    setLoading(true);

    try {
      console.log('📤 Sending request to:', `${API}/auth/admin-login`);
      const response = await axios.post(`${API}/auth/admin-login`, formData);
      console.log('✅ Response:', response);
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('role', 'admin');
        
        setAuth(true);
        setRole('admin');
        
        toast.success('Admin login successful!');
        navigate('/admin-dashboard');
      }
    } catch (error) {
      console.error('❌ Error:', error);
      console.error('❌ Error response:', error.response);
      toast.error(error.response?.data?.detail || 'Admin login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('✅ Form submitted');
    await handleLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-4 text-slate-300 hover:text-white"
          data-testid="back-to-home-btn"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card className="glass-effect border-slate-700 animate-fade-in" data-testid="admin-login-card">
          <CardHeader className="text-center">
            <img
              src="https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0"
              alt="Logo"
              className="w-20 h-20 mx-auto mb-4 rounded-full"
            />
            <CardTitle className="text-3xl gradient-text">Admin Login</CardTitle>
            <CardDescription className="text-slate-400">Access admin dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form 
              onSubmit={handleSubmit} 
              onInvalid={(e) => console.error('❌ Form validation failed:', e.target)}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="email" className="text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  data-testid="admin-email-input"
                  placeholder="admin@tradebooming.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="admin-password-input"
                  placeholder="Enter admin password"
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
                  data-testid="admin-pin-input"
                  placeholder="Enter 6-digit PIN"
                  value={formData.pin}
                  onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  maxLength={6}
                  required
                />
              </div>

              <button
                type="button"
                data-testid="admin-login-submit-btn"
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-full py-6 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading}
                onClick={async (e) => {
                  e.preventDefault();
                  console.log('🖱️ Button clicked directly!');
                  console.log('🖱️ Form data:', formData);
                  await handleLogin();
                }}
              >
                {loading ? 'Logging in...' : 'Admin Login'}
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminLogin;

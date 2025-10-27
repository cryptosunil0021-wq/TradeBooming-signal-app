import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const AdminLoginNew = ({ setAuth, setRole }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    console.log('🚀 Login function called!');
    console.log('📧 Email:', email);
    console.log('🔒 Password length:', password.length);
    console.log('🔢 PIN:', pin);
    console.log('🌐 Backend URL:', BACKEND_URL);

    if (!email || !password || !pin) {
      toast.error('Please fill all fields');
      return;
    }

    setLoading(true);

    try {
      const url = `${BACKEND_URL}/api/auth/admin-login`;
      console.log('📤 Sending request to:', url);
      
      const response = await axios.post(url, {
        email,
        password,
        pin
      });

      console.log('✅ Response:', response.data);

      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('role', 'admin');
        
        setAuth(true);
        setRole('admin');
        
        toast.success('Admin login successful!');
        navigate('/admin-dashboard');
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md bg-slate-800 rounded-lg p-8 border border-slate-700">
        <h1 className="text-3xl font-bold text-center mb-6 text-purple-500">Admin Login</h1>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded text-white"
              placeholder="admin@tradebooming.com"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded text-white"
              placeholder="Enter password"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">6-Digit PIN</label>
            <input
              type="text"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              maxLength={6}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded text-white"
              placeholder="Enter PIN"
            />
          </div>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-4 rounded-full disabled:opacity-50 mt-6"
          >
            {loading ? 'Logging in...' : 'Admin Login'}
          </button>

          <button
            onClick={() => navigate('/')}
            className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded mt-3"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginNew;

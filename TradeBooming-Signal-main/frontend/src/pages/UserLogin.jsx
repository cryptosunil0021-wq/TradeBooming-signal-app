import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UserLogin = ({ setAuth, setRole }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    pin: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, formData);
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('role', 'user');
        localStorage.setItem('userName', response.data.user.name);
        
        setAuth(true);
        setRole('user');
        
        toast.success('Login successful!');
        navigate('/user-dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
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

        <Card className="glass-effect border-slate-700 animate-fade-in" data-testid="user-login-card">
          <CardHeader className="text-center">
            <img
              src="https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0"
              alt="Logo"
              className="w-20 h-20 mx-auto mb-4 rounded-full"
            />
            <CardTitle className="text-3xl gradient-text">User Login</CardTitle>
            <CardDescription className="text-slate-400">Access your trading dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  data-testid="user-email-input"
                  placeholder="Enter your email"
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
                  data-testid="user-password-input"
                  placeholder="Enter your password"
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
                  data-testid="user-pin-input"
                  placeholder="Enter 6-digit PIN"
                  value={formData.pin}
                  onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                  maxLength={6}
                  required
                />
              </div>

              <Button
                type="submit"
                data-testid="user-login-submit-btn"
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full py-6"
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Login'}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-2">
              <Link
                to="/forgot-password"
                data-testid="forgot-password-link"
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                Forgot Password?
              </Link>
              <div className="text-slate-400 text-sm">
                Don't have an account?{' '}
                <Link to="/register" data-testid="register-link" className="text-blue-400 hover:text-blue-300">
                  Register here
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserLogin;

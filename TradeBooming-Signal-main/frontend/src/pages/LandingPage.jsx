import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { TrendingUp, Shield, Zap } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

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
            <h1 className="text-2xl font-bold gradient-text" data-testid="landing-header-title">Trade Booming</h1>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6">
            <span className="gradient-text">Professional Trading</span>
            <br />
            <span className="text-white">Signals Platform</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-12">
            Get accurate cryptocurrency trading signals with real-time market analysis. 
            Join thousands of successful traders today.
          </p>

          {/* Login Options */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              data-testid="user-login-btn"
              onClick={() => navigate('/user-login')}
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-6 text-lg rounded-full shadow-lg"
            >
              User Login
            </Button>
            <Button
              data-testid="admin-login-btn"
              onClick={() => navigate('/admin-login')}
              size="lg"
              variant="outline"
              className="border-2 border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-white px-8 py-6 text-lg rounded-full"
            >
              Admin Login
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="glass-effect p-8 rounded-2xl hover-card" data-testid="feature-signals">
            <TrendingUp className="w-12 h-12 text-blue-500 mb-4" />
            <h3 className="text-2xl font-bold mb-3">Accurate Signals</h3>
            <p className="text-slate-300">
              AI-powered market analysis delivering high-accuracy trading signals with optimal entry and exit points.
            </p>
          </div>

          <div className="glass-effect p-8 rounded-2xl hover-card" data-testid="feature-realtime">
            <Zap className="w-12 h-12 text-purple-500 mb-4" />
            <h3 className="text-2xl font-bold mb-3">Real-time Updates</h3>
            <p className="text-slate-300">
              Live price monitoring and instant signal notifications via Telegram for timely trading decisions.
            </p>
          </div>

          <div className="glass-effect p-8 rounded-2xl hover-card" data-testid="feature-risk">
            <Shield className="w-12 h-12 text-green-500 mb-4" />
            <h3 className="text-2xl font-bold mb-3">Risk Management</h3>
            <p className="text-slate-300">
              Comprehensive risk analysis with stop-loss recommendations and leverage suggestions for safe trading.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Brand */}
            <div data-testid="footer-brand">
              <h3 className="text-2xl font-bold gradient-text mb-4">Trade Booming</h3>
              <p className="text-slate-400 mb-4">
                Professional trading signals and market analysis to help you make informed trading decisions
              </p>
              <a
                href="https://drive.google.com/file/d/1U78XPAXY2hcsDkmmuaS8fVgUOdmgyipH/view?usp=drivesdk"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="download-apk-btn"
              >
                <Button className="bg-green-600 hover:bg-green-700 text-white rounded-full">
                  Download Android APK
                </Button>
              </a>
            </div>

            {/* Disclaimer */}
            <div data-testid="footer-disclaimer">
              <h3 className="text-xl font-bold mb-4">Disclaimer</h3>
              <p className="text-slate-400 text-sm">
                The trading signals provided on this website/app are for informational purposes only. 
                We are not responsible for any losses incurred based on our signals.
              </p>
            </div>

            {/* Social Links */}
            <div data-testid="footer-social">
              <h3 className="text-xl font-bold mb-4">Connect With Us</h3>
              <div className="flex gap-4">
                <a
                  href="https://t.me/aakhri_trade"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="social-telegram"
                  className="w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 flex items-center justify-center transition-all hover:scale-110"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z" />
                  </svg>
                </a>
                <a
                  href="https://www.youtube.com/@tradebooming"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="social-youtube"
                  className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all hover:scale-110"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/tradequeen2025"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="social-instagram"
                  className="w-12 h-12 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 hover:scale-110 flex items-center justify-center transition-all"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-500">
            <p>&copy; 2025 Trade Booming. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "@/pages/LandingPage";
import UserLogin from "@/pages/UserLogin";
import AdminLoginNew from "@/pages/AdminLoginNew";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import UserDashboard from "@/pages/UserDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import SplashScreen from "@/pages/SplashScreen";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    if (token && role) {
      setIsAuthenticated(true);
      setUserRole(role);
    }

    // Show splash for 2 seconds
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return <SplashScreen />;
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/user-login" element={<UserLogin setAuth={setIsAuthenticated} setRole={setUserRole} />} />
          <Route path="/admin-login" element={<AdminLoginNew setAuth={setIsAuthenticated} setRole={setUserRole} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route 
            path="/user-dashboard" 
            element={isAuthenticated && userRole === 'user' ? <UserDashboard /> : <Navigate to="/user-login" />} 
          />
          <Route 
            path="/admin-dashboard" 
            element={isAuthenticated && userRole === 'admin' ? <AdminDashboard /> : <Navigate to="/admin-login" />} 
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;

import { useEffect, useState } from 'react';

const SplashScreen = () => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      data-testid="splash-screen"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 transition-opacity duration-500 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="text-center animate-fade-in">
        <img
          src="https://lh3.googleusercontent.com/pw/AP1GczPaTED1rEEXsRia9FVPBzTrFfKdQfqDaX5CW4lOTQMqGRGGb7BiO4pMMmPlFXeNK4s5DK7Ogz-9P1dEWcIQuynobLH_xJBHyLDiebwpTXBztoXpOqWwMXlIpIRZDxWmJ_WdW5IbLkkZwV3WLJ7Dk-3E=w641-h641-s-no-gm?authuser=0"
          alt="Trade Booming Logo"
          data-testid="splash-logo"
          className="w-48 h-48 mx-auto mb-6 rounded-full shadow-2xl animate-pulse"
        />
        <h1 className="text-5xl font-bold gradient-text mb-2" data-testid="splash-title">
          Trade Booming
        </h1>
        <p className="text-xl text-slate-300" data-testid="splash-subtitle">
          Professional Trading Signals
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;

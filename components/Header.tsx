
import React, { useState, useRef, useEffect } from 'react';
import { Settings, ShieldCheck, Fingerprint, Globe, ArrowLeft, X, Check } from 'lucide-react';

interface HeaderProps {
  isAdmin: boolean;
  onToggleAdmin: () => void;
  isSharedMode?: boolean;
  onExitShared?: () => void;
}

const Header: React.FC<HeaderProps> = ({ isAdmin, onToggleAdmin, isSharedMode, onExitShared }) => {
  const [isPrompting, setIsPrompting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  
  // States for Long Press
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<number | null>(null);

  const HOLD_DURATION = 2000; // 2 seconds

  const startHolding = () => {
    if (isAdmin || isPrompting) return;
    
    setIsHolding(true);
    setHoldProgress(0);
    
    // Timer to trigger the action
    holdTimerRef.current = window.setTimeout(() => {
      finishHolding();
    }, HOLD_DURATION);

    // Interval to update UI progress
    const startTime = Date.now();
    progressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / HOLD_DURATION) * 100, 100);
      setHoldProgress(progress);
      if (progress >= 100) {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      }
    }, 20);
  };

  const cancelHolding = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setIsHolding(false);
    setHoldProgress(0);
  };

  const finishHolding = () => {
    cancelHolding();
    setIsPrompting(true);
    setError(false);
    setPassword('');
  };

  const handleAdminLogout = () => {
    if (isAdmin) {
      onToggleAdmin();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (password === '1234qweasZz') {
      onToggleAdmin();
      setIsPrompting(false);
      setPassword('');
      setError(false);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, []);

  return (
    <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-all ${
            isSharedMode ? 'bg-gradient-to-tr from-emerald-500 to-blue-600' : 'bg-gradient-to-tr from-blue-600 to-purple-600'
          }`}>
            {isSharedMode ? <Globe className="text-white" size={24} /> : <Settings className="text-white" size={24} />}
          </div>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black tracking-tight text-white uppercase italic leading-none">
              2612<span className="text-blue-500">Summary</span>
            </h1>
            {isSharedMode && <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-0.5">Live Published</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isSharedMode ? (
            <button 
              onClick={onExitShared}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 text-sm"
            >
              <ArrowLeft size={18} />
              <span>กลับหน้าหลักของฉัน</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 relative">
              {isPrompting && !isAdmin && (
                <form 
                  onSubmit={handleSubmit}
                  className="absolute right-full mr-3 flex items-center gap-2 bg-slate-800 border border-slate-700 p-1.5 rounded-2xl shadow-2xl animate-in fade-in slide-in-from-right-4 duration-300"
                >
                  <input
                    autoFocus
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="รหัสผ่าน Admin..."
                    className={`bg-slate-950 border ${error ? 'border-red-500' : 'border-slate-700'} text-white text-xs px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all w-32`}
                  />
                  <button 
                    type="submit"
                    className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shadow-lg"
                  >
                    <Check size={14} />
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsPrompting(false)}
                    className="p-2 text-slate-500 hover:text-slate-300"
                  >
                    <X size={14} />
                  </button>
                </form>
              )}

              <div className="group relative">
                <button 
                  onMouseDown={startHolding}
                  onMouseUp={cancelHolding}
                  onMouseLeave={cancelHolding}
                  onTouchStart={startHolding}
                  onTouchEnd={cancelHolding}
                  onClick={handleAdminLogout}
                  title={isAdmin ? "Sign out" : "Hold 2s to Scan"}
                  className={`relative flex items-center justify-center w-12 h-12 rounded-xl font-bold transition-all text-sm select-none shadow-lg overflow-hidden ${
                    isAdmin 
                      ? 'bg-purple-600 text-white border border-purple-500 shadow-purple-900/20' 
                      : isPrompting
                        ? 'bg-blue-600 text-white border border-blue-500'
                        : isHolding 
                          ? 'bg-slate-700 scale-95 border-blue-500/50'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700 cursor-pointer'
                  }`}
                >
                  {/* SVG Progress Circle */}
                  {isHolding && (
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="transparent"
                        className="text-blue-500 opacity-20"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="transparent"
                        strokeDasharray={125.6}
                        strokeDashoffset={125.6 - (125.6 * holdProgress) / 100}
                        className="text-blue-400 transition-all duration-75 ease-linear"
                      />
                    </svg>
                  )}
                  
                  {isAdmin ? <ShieldCheck size={22} /> : <Fingerprint size={22} className={`${!isPrompting && !isHolding && 'animate-pulse'} text-blue-400`} />}
                </button>
                
                {!isAdmin && !isPrompting && (
                  <div className="absolute top-full right-0 mt-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="bg-slate-800 border border-slate-700 text-[10px] text-slate-400 px-3 py-1.5 rounded-lg whitespace-nowrap shadow-xl">
                      Hold 2s to Login
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;

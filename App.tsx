import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { Login } from './pages/Login';
import { Feed } from './pages/Feed';
import { Watch } from './pages/Watch';
import { Admin } from './pages/Admin';
import { Profile } from './pages/Profile';
import { Chat } from './pages/Chat';
import { useAuth } from './context/AuthContext';
import { Loader2 } from 'lucide-react';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/" />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
    return (
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
          <Route path="/watch/:id" element={<ProtectedRoute><Watch /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/chat/:userId" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
        </Routes>
    );
}

const UpdateOverlay: React.FC = () => {
    // Initial Load Update
    const [initialLoading, setInitialLoading] = useState(true);
    // Triggered Update from Admin
    const { isUpdating } = useAuth();

    useEffect(() => {
        const timer = setTimeout(() => {
            setInitialLoading(false);
        }, 4000);
        return () => clearTimeout(timer);
    }, []);

    const showOverlay = initialLoading || isUpdating;

    if (!showOverlay) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-[#0f0f0f] flex flex-col items-center justify-center text-white">
            <div className="w-24 h-24 mb-8 relative">
                 <div className="absolute inset-0 border-4 border-gray-700 rounded-full"></div>
                 <div className="absolute inset-0 border-t-4 border-primary rounded-full animate-spin"></div>
                 <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 size={32} className="animate-pulse text-primary" />
                 </div>
            </div>
            <h1 className="text-2xl font-bold mb-2">
                {isUpdating ? 'Aplicando Atualizações do Desenvolvedor...' : 'Atualizando StreamVerse'}
            </h1>
            <p className="text-gray-400 animate-pulse">Otimizando recursos e melhorando a experiência...</p>
            <div className="mt-8 w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-primary animate-[wiggle_2s_linear_infinite]" style={{width: '100%', animation: 'progress 3s ease-in-out'}}></div>
            </div>
            <style>{`
                @keyframes progress {
                    0% { width: 0%; }
                    50% { width: 70%; }
                    100% { width: 100%; }
                }
            `}</style>
        </div>
    );
}

const App: React.FC = () => {
  return (
    <AuthProvider>
      <DataProvider>
        <HashRouter>
            <UpdateOverlay />
            <AppRoutes />
        </HashRouter>
      </DataProvider>
    </AuthProvider>
  );
};

export default App;
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Home, Upload, User as UserIcon, MessageSquare, Clock, Lock, Cloud } from 'lucide-react';
import { UserRole } from '../types';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, allUsers, logout, cloudSettings } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // BLOCKING OVERLAY FOR PENDING USERS
  if (currentUser?.pendingApproval) {
    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 text-center">
             <div className="bg-surface p-8 rounded-lg border border-red-900 max-w-md shadow-2xl flex flex-col items-center">
                 <div className="bg-red-900/20 p-4 rounded-full mb-6">
                    <Lock size={48} className="text-red-500" />
                 </div>
                 <h2 className="text-2xl font-bold mb-4 text-white">Acesso Bloqueado</h2>
                 <p className="text-gray-300 mb-8 leading-relaxed">
                    Você está bloqueado, aguarde sua aprovação em nosso aplicativo. Isso pode levar um tempo...
                 </p>
                 <button 
                    onClick={handleLogout} 
                    className="flex items-center gap-2 text-gray-400 hover:text-white border border-gray-700 px-6 py-2 rounded-full hover:bg-gray-800 transition"
                 >
                    <LogOut size={16} /> Voltar
                 </button>
             </div>
        </div>
    );
  }

  const isActive = (path: string) => location.pathname === path ? 'text-primary' : 'text-gray-400 hover:text-white';

  return (
    <div className="min-h-screen bg-background text-white flex flex-col md:flex-row">
      {/* Sidebar / Navigation */}
      <aside className="w-full md:w-64 bg-surface p-4 flex flex-col border-r border-gray-800 sticky top-0 h-auto md:h-screen z-20">
        <div className="flex items-center gap-2 mb-8">
            <span className="text-3xl font-bold text-primary">StreamVerse</span>
        </div>

        <nav className="flex-1 space-y-4">
          <Link to="/feed" className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${isActive('/feed')}`}>
            <Home size={20} /> Feed
          </Link>
          <Link to="/profile" className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${isActive('/profile')}`}>
            <UserIcon size={20} /> Perfil
          </Link>
          {currentUser?.role === UserRole.ADMIN && (
            <Link to="/admin" className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${isActive('/admin')}`}>
              <Upload size={20} /> Administração
            </Link>
          )}

          {/* Cloud Indicator */}
          <div className="mt-4 px-2 py-2 bg-black/40 rounded border border-gray-800 flex items-center gap-2 text-xs">
              <Cloud size={14} className={cloudSettings?.connected ? "text-green-500" : "text-gray-500"} />
              <span className={cloudSettings?.connected ? "text-green-500 font-bold" : "text-gray-500"}>
                  {cloudSettings?.connected ? 'Online (Nuvem Ativa)' : 'Modo Offline'}
              </span>
          </div>
        </nav>

        {/* Online Users List */}
        <div className="mt-8 mb-4 flex-1 overflow-y-auto">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Usuários Online</h3>
          <ul className="space-y-3">
            {allUsers.filter(u => u.isOnline).map(user => (
              <li key={user.id} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-1 rounded" onClick={() => navigate(`/chat/${user.id}`)}>
                <div className="relative">
                    <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full object-cover" />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-surface rounded-full"></span>
                </div>
                <div className="flex flex-col">
                    <span className="text-sm font-medium">{user.username}</span>
                    <span className="text-[10px] text-green-400">Encontra-se online</span>
                </div>
              </li>
            ))}
             {/* Offline users snippet */}
             {allUsers.filter(u => !u.isOnline).slice(0, 5).map(user => (
              <li key={user.id} className="flex items-center gap-2 opacity-50 p-1">
                 <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full object-cover grayscale" />
                 <div className="flex flex-col">
                    <span className="text-sm">{user.username}</span>
                    <span className="text-[10px]">Visto por último: {new Date(user.lastSeen).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                 </div>
              </li>
            ))}
          </ul>
        </div>

        <button onClick={handleLogout} className="flex items-center gap-2 text-gray-400 hover:text-red-500 mt-auto p-2">
          <LogOut size={20} /> Sair
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
};
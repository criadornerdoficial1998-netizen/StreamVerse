import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { fileToBase64 } from '../services/storageService';
import { UserRole } from '../types';
import { AlertTriangle, Clock, Cloud, Copy, RefreshCw, Smartphone, Monitor, CheckCircle } from 'lucide-react';

export const Profile: React.FC = () => {
  const { currentUser, updateUser, requestPermanent, cloudSettings, connectToCloud } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Edit States
  const [username, setUsername] = useState(currentUser?.username || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // Access Code Generator from Context (using connectToCloud as a proxy to trigger creation via AuthContext logic if needed, 
  // but better to use the exposed generateAccessCode from AuthContext if it existed, 
  // currently we reuse initializeCloud logic exposed via AuthContext or create a specific handler)
  // We will assume AuthContext has a wrapper, or we trigger it via existing methods.
  // Actually, let's use the 'initializeCloud' from AuthContext which creates the bucket.
  const { initializeCloud, syncNow } = useAuth();

  if (!currentUser) return <Layout>Loading...</Layout>;

  const handleSave = async () => {
      let newAvatar = currentUser.avatar;
      if (avatarFile) {
          newAvatar = await fileToBase64(avatarFile);
      }
      
      updateUser({
          ...currentUser,
          username,
          avatar: newAvatar
      });
      setIsEditing(false);
  };

  const handleGenerateCode = async () => {
      setIsGeneratingCode(true);
      // Create cloud bucket and sync current data
      const id = await initializeCloud();
      if (id) {
          await syncNow(); // Force push immediately
      }
      setIsGeneratingCode(false);
  };

  const copyToClipboard = () => {
      if (cloudSettings?.cloudId) {
          navigator.clipboard.writeText(cloudSettings.cloudId);
          setCopySuccess(true);
          setTimeout(() => setCopySuccess(false), 3000);
      }
  };

  let statusText = "Permanente";
  let statusColor = "text-green-500";

  if (!currentUser.isPermanent) {
      if (currentUser.role === UserRole.GUEST) {
          statusText = "Convidado (Temporário - 7 dias)";
          statusColor = "text-orange-400";
      } else if (currentUser.role === UserRole.USER) {
          statusText = "Usuário Padrão (Temporário - 30 dias)";
          statusColor = "text-yellow-400";
      }
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto mt-10 space-y-8">
        
        {/* Profile Header */}
        <div className="bg-surface p-8 rounded-lg shadow-lg">
            <div className="flex flex-col items-center mb-8">
                <div className="relative w-32 h-32 mb-4">
                    <img src={currentUser.avatar} alt="Profile" className="w-full h-full rounded-full object-cover border-4 border-primary" />
                    {isEditing && (
                        <label className="absolute bottom-0 right-0 bg-gray-800 p-2 rounded-full cursor-pointer hover:bg-gray-700">
                            <input type="file" className="hidden" accept="image/*" onChange={e => setAvatarFile(e.target.files?.[0] || null)} />
                            <span className="text-xs">Editar</span>
                        </label>
                    )}
                </div>
                
                {isEditing ? (
                    <input 
                        value={username} 
                        onChange={e => setUsername(e.target.value)} 
                        className="bg-black text-white p-2 rounded border border-gray-700 text-center text-2xl font-bold"
                    />
                ) : (
                    <h2 className="text-3xl font-bold">{currentUser.username}</h2>
                )}
                
                <span className="text-gray-400 font-semibold mt-2 text-sm uppercase tracking-wide">
                    {currentUser.role === UserRole.ADMIN ? 'Administrador' : currentUser.role === UserRole.GUEST ? 'Visitante' : 'Membro'}
                </span>
                <span className={`text-sm mt-1 font-medium ${statusColor} text-center`}>
                    Status: {statusText}
                    {!currentUser.isPermanent && currentUser.role !== UserRole.ADMIN && (
                    <span className="block text-xs text-red-400 mt-1 font-bold">
                        Ficou 30 dias sem entrar, a conta será apagada automaticamente!
                    </span>
                    )}
                </span>
            </div>

            <div className="space-y-4 border-t border-gray-700 pt-6">
                <div className="flex flex-col gap-3">
                    {isEditing ? (
                        <div className="flex gap-2">
                            <button onClick={handleSave} className="flex-1 bg-green-600 py-2 rounded font-bold">Salvar</button>
                            <button onClick={() => setIsEditing(false)} className="flex-1 bg-gray-600 py-2 rounded">Cancelar</button>
                        </div>
                    ) : (
                        <button onClick={() => setIsEditing(true)} className="w-full bg-gray-700 py-2 rounded hover:bg-gray-600 transition">Editar Perfil</button>
                    )}
                </div>
            </div>
        </div>

        {/* Universal Access Code Section (Requested Feature) */}
        <div className="bg-gradient-to-br from-blue-900/40 to-black p-8 rounded-lg border border-blue-800 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
                <Cloud size={100} />
            </div>
            
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-blue-100 relative z-10">
                <Cloud className="text-blue-500" /> Salvar Conta na Nuvem
            </h3>
            
            <p className="text-gray-300 text-sm mb-6 relative z-10">
                Gere um <strong>Código Único</strong> para salvar todos os seus dados (login, senha, posts). 
                Use este código para conectar e entrar em qualquer outro dispositivo (Celular, PC, Tablet).
            </p>

            {!cloudSettings?.connected ? (
                 <div className="relative z-10">
                    <button 
                        onClick={handleGenerateCode} 
                        disabled={isGeneratingCode}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-lg font-bold flex items-center justify-center gap-3 transition shadow-lg"
                    >
                        {isGeneratingCode ? (
                            <RefreshCw className="animate-spin" /> 
                        ) : (
                            <RefreshCw /> 
                        )}
                        {isGeneratingCode ? 'Criando servidor seguro...' : 'GERAR CÓDIGO DE ACESSO AGORA'}
                    </button>
                    <p className="text-xs text-center text-gray-500 mt-2">Clique para salvar sua conta permanentemente na nuvem.</p>
                 </div>
            ) : (
                <div className="bg-black/60 p-6 rounded-lg border border-blue-500/50 relative z-10">
                    <label className="block text-xs text-blue-400 font-bold mb-2 uppercase tracking-wider">
                        Seu Código de Acesso Universal
                    </label>
                    <div className="flex items-center gap-2 mb-4">
                        <code className="flex-1 bg-black p-4 rounded text-lg font-mono tracking-widest text-white border border-gray-700 text-center select-all">
                            {cloudSettings.cloudId}
                        </code>
                        <button 
                            onClick={copyToClipboard}
                            className="bg-blue-600 hover:bg-blue-500 p-4 rounded text-white transition shadow-lg"
                            title="Copiar Código"
                        >
                            {copySuccess ? <CheckCircle /> : <Copy />}
                        </button>
                    </div>
                    
                    <div className="bg-yellow-900/20 border border-yellow-700/50 p-4 rounded text-xs text-yellow-200 flex gap-3 items-start">
                        <AlertTriangle className="shrink-0" size={16} />
                        <div>
                            <strong>Guarde este código!</strong><br/>
                            Ele é a chave única para sua conta. Se você trocar de celular ou usar um computador, basta inserir este código na tela de Login em "Entrar com Código de Acesso" para recuperar tudo.
                        </div>
                    </div>
                    
                    <div className="mt-4 flex gap-4 text-xs text-gray-400 justify-center">
                        <span className="flex items-center gap-1"><Smartphone size={12}/> Celular</span>
                        <span className="flex items-center gap-1"><Monitor size={12}/> Computador</span>
                        <span className="flex items-center gap-1"><Cloud size={12}/> Tablet</span>
                    </div>
                </div>
            )}
        </div>

      </div>
    </Layout>
  );
};
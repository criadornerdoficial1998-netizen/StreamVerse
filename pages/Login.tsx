import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { fileToBase64 } from '../services/storageService';
import { X, CheckCircle, ArrowRight, Lock, Cloud, Server, Smartphone, Monitor } from 'lucide-react';

export const Login: React.FC = () => {
  const { login, loginAsGuest, register, verifyEmail, resetPassword, connectToCloud } = useAuth();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showCloudModal, setShowCloudModal] = useState(false);
  
  // Forgot Password States
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(0); // 0: Email, 1: Loading/Sent, 2: New Pass
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [guestName, setGuestName] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  
  // Cloud ID Input
  const [inputCloudId, setInputCloudId] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const result = login(email, password);
    if (result.success) {
      navigate('/feed');
    } else {
      alert(result.message);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guestName.trim()) {
      loginAsGuest(guestName);
      navigate('/feed');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    let avatarUrl = '';
    if (avatar) {
        avatarUrl = await fileToBase64(avatar);
    }
    
    register({ email, password, username, avatar: avatarUrl });
    setIsRegistering(false);
    alert("Cadastro efetuado! Aguarde a aprovação do Administrador para entrar.");
  };

  const handleConnectCloud = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inputCloudId) return;
      
      const success = await connectToCloud(inputCloudId);
      if (success) {
          alert("Conectado com sucesso! Seus dados foram restaurados. Tente fazer login agora.");
          setShowCloudModal(false);
      } else {
          alert("Falha ao conectar. Verifique se o Código Único está correto.");
      }
  };

  // Forgot Password Logic
  const handleForgotCheckEmail = (e: React.FormEvent) => {
      e.preventDefault();
      if (!verifyEmail(resetEmail)) {
          alert("Não existe nenhuma conta com este email.");
          return;
      }
      setForgotStep(1);
      setTimeout(() => {
          setForgotStep(2); 
      }, 2000);
  };

  const handleResetPassword = (e: React.FormEvent) => {
      e.preventDefault();
      if (newPassword.length < 3) {
          alert("A senha deve ter no mínimo 3 caracteres.");
          return;
      }
      resetPassword(resetEmail, newPassword);
      alert("Senha redefinida com sucesso! Agora você pode entrar.");
      setShowForgotModal(false);
      setForgotStep(0);
      setResetEmail('');
      setNewPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[url('https://assets.nflxext.com/ffe/siteui/vlv3/f85718e0-bc46-4f47-90f8-27d191843719/d7dbb953-d15f-4277-ac3e-5f9035111165/BR-pt-20230220-popsignuptwoweeks-perspective_alpha_website_large.jpg')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/70"></div>
      
      {/* Cloud Connect Button (Top Right) */}
      <div className="absolute top-4 right-4 z-20">
          <button 
            onClick={() => setShowCloudModal(true)}
            className="flex items-center gap-2 bg-blue-900/80 hover:bg-blue-800 text-white px-4 py-2 rounded-full border border-blue-700 backdrop-blur-sm transition shadow-lg"
          >
              <Cloud size={18} />
              <span className="text-xs md:text-sm font-bold">Entrar com Código de Acesso (Nuvem)</span>
          </button>
      </div>
      
      <div className="relative z-10 w-full max-w-md bg-black/80 p-8 rounded-lg shadow-2xl border border-gray-800 backdrop-blur-sm">
        <h1 className="text-4xl font-bold mb-6 text-primary text-center">StreamVerse</h1>
        
        {!isRegistering ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <h2 className="text-2xl font-semibold mb-4">Entrar</h2>
            <input
              type="email"
              placeholder="Email"
              className="w-full p-3 bg-surface rounded text-white border border-gray-700 focus:border-primary outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Senha"
              className="w-full p-3 bg-surface rounded text-white border border-gray-700 focus:border-primary outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="w-full bg-primary py-3 rounded font-bold hover:bg-red-700 transition">
              Entrar
            </button>
            <div className="flex justify-center mt-2">
                <button 
                  type="button" 
                  onClick={() => setShowForgotModal(true)} 
                  className="text-xs text-gray-400 hover:text-white"
                >
                    Esqueci minha senha
                </button>
            </div>
            <div className="flex justify-between items-center text-sm text-gray-400 mt-4 border-t border-gray-800 pt-4">
                <button type="button" onClick={() => setShowGuestModal(true)} className="hover:text-white underline">Entrar como Convidado</button>
                <button type="button" onClick={() => setIsRegistering(true)} className="hover:text-white underline">Cadastrar-se</button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
             <h2 className="text-2xl font-semibold mb-4">Criar Conta</h2>
             <input
              type="text"
              placeholder="Nome de Usuário"
              className="w-full p-3 bg-surface rounded text-white border border-gray-700 outline-none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Email"
              className="w-full p-3 bg-surface rounded text-white border border-gray-700 outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Senha"
              className="w-full p-3 bg-surface rounded text-white border border-gray-700 outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="text-sm text-gray-400">
                <label className="block mb-1">Foto de Perfil</label>
                <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setAvatar(e.target.files ? e.target.files[0] : null)}
                    className="w-full"
                />
            </div>

            <button type="submit" className="w-full bg-primary py-3 rounded font-bold hover:bg-red-700 transition">
              Cadastrar
            </button>
            
            <button type="button" onClick={() => setIsRegistering(false)} className="w-full text-gray-400 text-sm hover:text-white pt-2">
              Voltar para Login
            </button>
          </form>
        )}
      </div>

      {/* Guest Modal */}
      {showGuestModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="bg-surface p-6 rounded-lg w-full max-w-sm border border-gray-700 relative">
                <button onClick={() => setShowGuestModal(false)} className="absolute top-2 right-2 text-gray-400 hover:text-white">
                    <X size={20} />
                </button>
                <h3 className="text-xl font-bold mb-4">Nome de Convidado</h3>
                <p className="text-sm text-gray-400 mb-4">Escolha como quer ser chamado durante esta sessão.</p>
                <form onSubmit={handleGuestSubmit}>
                    <input 
                        type="text"
                        placeholder="Ex: Visitante01"
                        className="w-full p-2 bg-black border border-gray-700 rounded text-white mb-4 outline-none focus:border-primary"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        required
                    />
                    <button type="submit" className="w-full bg-primary py-2 rounded font-bold hover:bg-red-700">
                        Entrar
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* Cloud Connect Modal (Universal Access Code) */}
      {showCloudModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md">
              <div className="bg-surface p-8 rounded-lg w-full max-w-md border border-gray-700 relative shadow-2xl">
                  <button onClick={() => setShowCloudModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                      <X size={20} />
                  </button>
                  
                  <div className="flex flex-col items-center mb-6">
                      <div className="bg-blue-900/30 p-4 rounded-full mb-4 ring-4 ring-blue-900/20">
                          <Cloud size={48} className="text-blue-500" />
                      </div>
                      <h3 className="text-2xl font-bold">Conectar Dispositivo</h3>
                      
                      <div className="bg-black/50 p-4 rounded-lg mt-4 border border-gray-800 text-center">
                          <p className="text-gray-300 text-sm mb-2">
                              Tem uma conta em outro celular ou PC?
                          </p>
                          <p className="text-gray-400 text-xs leading-relaxed">
                              Insira o <strong>Código de Acesso Único</strong> (gerado no seu Perfil anterior) para sincronizar tudo. Isso irá restaurar seu login, senha e histórico para este dispositivo.
                          </p>
                      </div>
                  </div>

                  <form onSubmit={handleConnectCloud}>
                      <label className="block text-xs text-blue-400 font-bold mb-2 uppercase tracking-wide">Cole seu Código Único Aqui:</label>
                      <div className="relative">
                          <input 
                              type="text"
                              placeholder="Ex: 550e8400-e29b..."
                              className="w-full p-4 bg-black border border-gray-700 rounded-lg text-white mb-6 outline-none focus:border-blue-500 font-mono text-center tracking-widest text-lg shadow-inner"
                              value={inputCloudId}
                              onChange={(e) => setInputCloudId(e.target.value)}
                              required
                          />
                      </div>
                      <button type="submit" className="w-full bg-blue-600 py-4 rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-2 transition transform hover:scale-[1.02]">
                          <Server size={20} /> CARREGAR DADOS DA CONTA
                      </button>
                      <p className="text-[10px] text-gray-600 text-center mt-4">
                          * Certifique-se de ter gerado o código no dispositivo de origem.
                      </p>
                  </form>
              </div>
          </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md">
              <div className="bg-surface p-8 rounded-lg w-full max-w-sm border border-gray-700 relative shadow-2xl">
                  <button onClick={() => { setShowForgotModal(false); setForgotStep(0); setResetEmail(''); }} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                      <X size={20} />
                  </button>
                  
                  {forgotStep === 0 && (
                      <form onSubmit={handleForgotCheckEmail}>
                          <h3 className="text-xl font-bold mb-2 flex items-center gap-2"><Lock size={20}/> Recuperar Senha</h3>
                          <p className="text-sm text-gray-400 mb-6">Digite o email associado à sua conta para receber o link de redefinição.</p>
                          <input 
                              type="email"
                              placeholder="Seu email cadastrado"
                              className="w-full p-3 bg-black border border-gray-700 rounded text-white mb-4 outline-none focus:border-primary"
                              value={resetEmail}
                              onChange={(e) => setResetEmail(e.target.value)}
                              required
                          />
                          <button type="submit" className="w-full bg-primary py-3 rounded font-bold hover:bg-red-700 flex items-center justify-center gap-2">
                              Recuperar Senha <ArrowRight size={16} />
                          </button>
                      </form>
                  )}

                  {forgotStep === 1 && (
                      <div className="text-center py-6">
                          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                          <h3 className="text-lg font-bold mb-2">Enviando Link...</h3>
                          <p className="text-gray-400 text-sm">Verifique sua caixa de entrada.</p>
                      </div>
                  )}

                  {forgotStep === 2 && (
                      <form onSubmit={handleResetPassword}>
                          <h3 className="text-xl font-bold mb-2 text-green-500 flex items-center gap-2"><CheckCircle size={20} /> Link Verificado</h3>
                          <p className="text-sm text-gray-400 mb-6">Defina sua nova senha abaixo.</p>
                          
                          <input 
                              type="text"
                              disabled
                              value={resetEmail}
                              className="w-full p-3 bg-gray-800 border border-gray-700 rounded text-gray-400 mb-2 text-sm cursor-not-allowed"
                          />
                          
                          <input 
                              type="password"
                              placeholder="Nova Senha"
                              className="w-full p-3 bg-black border border-gray-700 rounded text-white mb-4 outline-none focus:border-primary"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              required
                              minLength={3}
                          />
                          <button type="submit" className="w-full bg-green-600 py-3 rounded font-bold hover:bg-green-700">
                              Redefinir Senha
                          </button>
                      </form>
                  )}
              </div>
          </div>
      )}
    </div>
  );
};
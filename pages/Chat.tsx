import React, { useState, useEffect, useRef } from 'react';
import { Layout } from '../components/Layout';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { UserRole } from '../types';
import { ArrowLeft, Send, Lock, Clock, CheckCircle } from 'lucide-react';

export const Chat: React.FC = () => {
  const { userId } = useParams(); // Target user ID
  const { currentUser, allUsers, chatPermissions, requestAdminChat, respondToChatRequest } = useAuth();
  const { messages, sendMessage } = useData();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [requestText, setRequestText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const targetUser = allUsers.find(u => u.id === userId);

  // Filter conversation
  const conversation = messages.filter(m => 
    (m.senderId === currentUser?.id && m.receiverId === userId) ||
    (m.senderId === userId && m.receiverId === currentUser?.id)
  ).sort((a, b) => a.timestamp - b.timestamp);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  if (!currentUser || !targetUser) return <Layout><div>Usuário não encontrado.</div></Layout>;

  // --- PERMISSION CHECK LOGIC ---
  const isTargetAdmin = targetUser.role === UserRole.ADMIN;
  const amIAdmin = currentUser.role === UserRole.ADMIN;
  
  // Rules:
  // 1. Admin can chat with anyone (amIAdmin = true) -> PASS
  // 2. User to User (isTargetAdmin = false) -> PASS
  // 3. User to Admin -> Check Permissions
  
  let canChat = true;
  let permissionStatus: 'NONE' | 'PENDING' | 'REJECTED' | 'APPROVED' = 'NONE';
  let rejectedUntil = 0;

  if (!amIAdmin && isTargetAdmin) {
      const perm = chatPermissions.find(p => p.userId === currentUser.id);
      if (!perm) {
          canChat = false;
          permissionStatus = 'NONE';
      } else if (perm.status === 'APPROVED') {
          canChat = true;
          permissionStatus = 'APPROVED';
      } else if (perm.status === 'PENDING') {
          canChat = false;
          permissionStatus = 'PENDING';
      } else if (perm.status === 'REJECTED') {
          // Check timestamp
          if (perm.rejectedUntil && Date.now() < perm.rejectedUntil) {
              canChat = false;
              permissionStatus = 'REJECTED';
              rejectedUntil = perm.rejectedUntil;
          } else {
              // Time passed, treat as NONE (can request again)
              canChat = false;
              permissionStatus = 'NONE';
          }
      }
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    // Send the message
    sendMessage({
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        receiverId: targetUser.id,
        text: text,
        timestamp: Date.now()
    });

    // AUTO-APPROVE LOGIC:
    // If Admin sends a message to a user, automatically grant that user permission to reply.
    if (amIAdmin && !isTargetAdmin) {
        const existingPerm = chatPermissions.find(p => p.userId === targetUser.id);
        // If no permission exists OR it's not approved yet, approve it now.
        if (!existingPerm || existingPerm.status !== 'APPROVED') {
            respondToChatRequest(targetUser.id, true);
        }
    }

    setText('');
  };

  const handleRequestPermission = (e: React.FormEvent) => {
      e.preventDefault();
      if (!requestText.trim()) return;
      requestAdminChat(requestText);
  };

  // --- RENDER FOR BLOCKED STATES (Only for Users trying to talk to Admin) ---
  if (!canChat) {
       return (
           <Layout>
               <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 hover:text-white mb-4">
                    <ArrowLeft size={20} /> Voltar
               </button>
               <div className="flex flex-col items-center justify-center h-[calc(100vh-150px)] bg-surface rounded-lg p-8 border border-gray-800 text-center">
                    <div className="bg-gray-800 p-4 rounded-full mb-6 relative">
                        <img src={targetUser.avatar} className="w-16 h-16 rounded-full opacity-50" alt="Admin" />
                        <div className="absolute -bottom-2 -right-2 bg-red-600 p-2 rounded-full border-4 border-surface">
                            <Lock size={20} />
                        </div>
                    </div>
                    
                    <h2 className="text-2xl font-bold mb-2">Chat Privado com Administrador</h2>
                    
                    {permissionStatus === 'PENDING' && (
                        <div className="bg-blue-900/20 text-blue-200 px-6 py-4 rounded-lg border border-blue-800">
                             <h3 className="font-bold mb-1">Solicitação Enviada</h3>
                             <p className="text-sm">Aguarde o Administrador aceitar sua solicitação.</p>
                        </div>
                    )}

                    {permissionStatus === 'REJECTED' && (
                        <div className="bg-red-900/20 text-red-200 px-6 py-4 rounded-lg border border-red-800">
                             <h3 className="font-bold mb-1">Solicitação Recusada</h3>
                             <p className="text-sm mb-2">Você deve esperar 15 minutos para tentar novamente.</p>
                             <div className="flex items-center justify-center gap-2 font-mono text-xl">
                                <Clock size={20} />
                                {Math.ceil((rejectedUntil - Date.now()) / 60000)} minutos restantes
                             </div>
                        </div>
                    )}

                    {permissionStatus === 'NONE' && (
                        <div className="max-w-md w-full">
                            <p className="text-gray-400 mb-6">
                                Para conversar com o Administrador, você precisa solicitar permissão. 
                                Envie uma mensagem inicial explicando o motivo.
                            </p>
                            <form onSubmit={handleRequestPermission} className="space-y-4">
                                <textarea 
                                    className="w-full bg-black border border-gray-700 rounded p-3 text-white outline-none focus:border-primary min-h-[100px]"
                                    placeholder="Olá Admin, gostaria de falar sobre..."
                                    value={requestText}
                                    onChange={e => setRequestText(e.target.value)}
                                    required
                                />
                                <button type="submit" className="w-full bg-primary py-3 rounded font-bold hover:bg-red-700 transition">
                                    Enviar Solicitação
                                </button>
                            </form>
                        </div>
                    )}
               </div>
           </Layout>
       );
  }

  // --- RENDER STANDARD CHAT ---
  return (
    <Layout>
      <div className="h-[calc(100vh-100px)] flex flex-col max-w-4xl mx-auto bg-surface rounded-lg overflow-hidden shadow-xl border border-gray-800">
        
        {/* Header */}
        <div className="p-4 bg-black/50 border-b border-gray-700 flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-white"><ArrowLeft /></button>
            <img src={targetUser.avatar} className="w-10 h-10 rounded-full object-cover" alt="User" />
            <div>
                <h2 className="font-bold flex items-center gap-2">
                    {targetUser.username}
                    {amIAdmin && !isTargetAdmin && (
                        <span className="text-[10px] bg-blue-900 text-blue-200 px-2 py-0.5 rounded border border-blue-700">
                            Ao enviar mensagem, você libera o chat para este usuário.
                        </span>
                    )}
                </h2>
                <span className={`text-xs ${targetUser.isOnline ? 'text-green-500' : 'text-gray-500'}`}>
                    {targetUser.isOnline ? 'Online' : 'Offline'}
                </span>
            </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="text-center text-xs text-gray-500 my-4">
                As mensagens são temporárias e desaparecem após 24 horas.
            </div>
            {conversation.map(msg => {
                const isMe = msg.senderId === currentUser.id;
                return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] p-3 rounded-lg ${isMe ? 'bg-primary text-white rounded-br-none' : 'bg-gray-700 text-gray-100 rounded-bl-none'}`}>
                            <p>{msg.text}</p>
                            <span className="text-[10px] opacity-70 block text-right mt-1">
                                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                        </div>
                    </div>
                );
            })}
            <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 bg-black/50 border-t border-gray-700 flex gap-2">
            <input 
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Digite sua mensagem..."
                className="flex-1 bg-surface border border-gray-600 rounded-full px-4 focus:border-primary outline-none"
            />
            <button type="submit" className="bg-primary p-3 rounded-full hover:bg-red-700 transition">
                <Send size={20} />
            </button>
        </form>

      </div>
    </Layout>
  );
};
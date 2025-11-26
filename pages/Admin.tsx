import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { UserRole, ContentCategory, Post, Season, Episode } from '../types';
import { useNavigate } from 'react-router-dom';
import { fileToBase64 } from '../services/storageService';
import { generateDescription } from '../services/geminiService';
import { Wand2, Trash2, CheckCircle, XCircle, User as UserIcon, Send, Bot, Terminal, Plus, Minus, FolderPlus, PlayCircle, Cloud, Upload as UploadIcon, Download, RefreshCw, Copy, Loader2, Server } from 'lucide-react';

export const Admin: React.FC = () => {
  const { 
      currentUser, allUsers, approveUser, rejectUser, 
      chatPermissions, respondToChatRequest, 
      triggerSystemUpdate, systemLogs, 
      exportData, importData,
      cloudSettings, initializeCloud, syncNow
  } = useAuth();
  const { addPost, removePost, posts } = useData();
  const navigate = useNavigate();

  // New Post State
  const [contentType, setContentType] = useState<'SINGLE' | 'SERIES'>('SINGLE');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ContentCategory>(ContentCategory.MOVIE);
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null); // For Single Video
  const [isGenerating, setIsGenerating] = useState(false);

  // Cloud State
  const [isCreatingCloud, setIsCreatingCloud] = useState(false);

  // Series State
  const [seasons, setSeasons] = useState<Season[]>([{ id: 's1', number: 1, episodes: [] }]);

  // System Update State
  const [updateInstruction, setUpdateInstruction] = useState('');

  // Checks
  if (!currentUser || currentUser.role !== UserRole.ADMIN) {
      return <Layout><div className="text-red-500 p-10">Acesso Negado. Apenas para o Administrador.</div></Layout>;
  }

  const handleAI = async () => {
    if (!title) return alert("Digite um título primeiro.");
    setIsGenerating(true);
    const desc = await generateDescription(title, category);
    setDescription(desc);
    setIsGenerating(false);
  };

  // --- Series Logic ---
  const addSeason = () => {
      setSeasons([...seasons, { id: `s${Date.now()}`, number: seasons.length + 1, episodes: [] }]);
  };

  const addEpisode = (seasonId: string) => {
      setSeasons(seasons.map(s => {
          if (s.id === seasonId) {
              return { 
                  ...s, 
                  episodes: [...s.episodes, { id: `ep${Date.now()}`, title: `Episódio ${s.episodes.length + 1}`, videoUrl: '' }] 
              };
          }
          return s;
      }));
  };

  const updateEpisodeTitle = (seasonId: string, epId: string, newTitle: string) => {
      setSeasons(seasons.map(s => {
          if (s.id === seasonId) {
              return { 
                  ...s, 
                  episodes: s.episodes.map(e => e.id === epId ? { ...e, title: newTitle } : e)
              };
          }
          return s;
      }));
  };

  const updateEpisodeVideo = (seasonId: string, epId: string, file: File) => {
      const url = URL.createObjectURL(file);
      setSeasons(seasons.map(s => {
          if (s.id === seasonId) {
              return { 
                  ...s, 
                  episodes: s.episodes.map(e => e.id === epId ? { ...e, videoUrl: url } : e)
              };
          }
          return s;
      }));
  };

  // --- Publish Logic ---
  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverFile) return alert("Capa é obrigatória.");
    
    if (contentType === 'SINGLE' && !videoFile) return alert("Vídeo é obrigatório para filmes.");
    if (contentType === 'SERIES') {
        // Check if at least one episode exists
        const totalEps = seasons.reduce((acc, s) => acc + s.episodes.length, 0);
        if (totalEps === 0) return alert("Adicione pelo menos um episódio.");
    }

    try {
        const coverBase64 = await fileToBase64(coverFile);
        let videoUrl = '';
        if (contentType === 'SINGLE' && videoFile) {
             videoUrl = URL.createObjectURL(videoFile);
        }

        const newPost: Post = {
            id: `post-${Date.now()}`,
            title,
            description,
            category,
            coverImage: coverBase64,
            videoUrl: videoUrl,
            contentType,
            seasons: contentType === 'SERIES' ? seasons : undefined,
            duration,
            releaseDate,
            timestamp: Date.now(),
            likes: [],
            views: 0
        };

        addPost(newPost);
        alert("Publicado com sucesso!");
        // Reset form
        setTitle('');
        setDescription('');
        setCoverFile(null);
        setVideoFile(null);
        setDuration('');
        setSeasons([{ id: 's1', number: 1, episodes: [] }]);
    } catch (err) {
        console.error(err);
        alert("Erro ao publicar.");
    }
  };

  const handleSystemUpdate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!updateInstruction.trim()) return;
      triggerSystemUpdate(updateInstruction);
      setUpdateInstruction('');
  };

  // --- Cloud Logic ---
  const handleCreateCloud = async () => {
      if (isCreatingCloud) return;

      if (window.confirm("Isso criará um novo servidor na nuvem e enviará todos os dados atuais. Isso pode levar alguns segundos. Continuar?")) {
          setIsCreatingCloud(true);
          try {
              const id = await initializeCloud();
              if (id) {
                  alert("✅ Servidor criado com SUCESSO!\n\nID: " + id + "\n\nUse este ID em outros dispositivos para conectar.");
              } else {
                  alert("❌ Erro ao criar servidor.\nVerifique sua conexão ou se há muitos dados (imagens pesadas) para enviar.");
              }
          } catch (error) {
              alert("Erro inesperado ao conectar à nuvem.");
          } finally {
              setIsCreatingCloud(false);
          }
      }
  };

  const copyCloudId = () => {
      if (cloudSettings?.cloudId) {
          navigator.clipboard.writeText(cloudSettings.cloudId);
          alert("ID da Nuvem copiado!");
      }
  }

  const pendingUsers = allUsers.filter(u => u.pendingApproval);
  const firstPending = pendingUsers.length > 0 ? pendingUsers[0] : null;
  const pendingChatRequests = chatPermissions.filter(p => p.status === 'PENDING');

  return (
    <Layout>
      <div className="flex flex-col gap-6 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h1 className="text-3xl font-bold text-primary">Painel do Administrador</h1>
            
            {/* CLOUD STATUS WIDGET */}
            <div className={`w-full md:w-auto p-4 rounded-lg border flex items-center gap-4 transition-all ${cloudSettings?.connected ? 'bg-green-900/20 border-green-800' : 'bg-gray-800 border-gray-700'}`}>
                <div className="bg-black/50 p-3 rounded-full">
                    {isCreatingCloud ? (
                        <Loader2 size={24} className="text-blue-500 animate-spin" />
                    ) : (
                        <Cloud size={24} className={cloudSettings?.connected ? "text-green-500" : "text-gray-500"} />
                    )}
                </div>
                <div className="flex-1">
                    <h3 className="font-bold text-sm">Status da Nuvem: {cloudSettings?.connected ? 'Online' : 'Offline'}</h3>
                    {cloudSettings?.connected ? (
                        <div className="flex items-center gap-2 mt-1">
                             <code className="bg-black px-2 py-0.5 rounded text-xs text-gray-300 font-mono select-all">
                                 {cloudSettings.cloudId}
                             </code>
                             <button onClick={copyCloudId} className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/10" title="Copiar ID">
                                 <Copy size={14} />
                             </button>
                             <button onClick={syncNow} className="ml-2 text-green-400 hover:text-green-300 p-1 rounded hover:bg-white/10" title="Sincronizar Agora">
                                 <RefreshCw size={14} />
                             </button>
                        </div>
                    ) : (
                        <button 
                            onClick={handleCreateCloud} 
                            disabled={isCreatingCloud}
                            className={`mt-2 text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-full flex items-center gap-2 transition ${isCreatingCloud ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isCreatingCloud ? 'Criando...' : (
                                <><Server size={12} /> Ativar Nuvem Automática</>
                            )}
                        </button>
                    )}
                </div>
            </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Create Post Section */}
          <div className="bg-surface p-6 rounded-lg">
              <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Nova Postagem</h2>
              <form onSubmit={handlePublish} className="space-y-4">
                  {/* Content Type Switcher */}
                  <div className="flex bg-black p-1 rounded-lg mb-4">
                      <button 
                        type="button"
                        onClick={() => setContentType('SINGLE')}
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition ${contentType === 'SINGLE' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}
                      >
                          Filme (Vídeo Único)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setContentType('SERIES')}
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition ${contentType === 'SERIES' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}
                      >
                          Série / Anime (Episódios)
                      </button>
                  </div>

                  <div>
                      <label className="block text-sm text-gray-400 mb-1">Título</label>
                      <input 
                        className="w-full bg-black border border-gray-700 p-2 rounded text-white"
                        value={title} onChange={e => setTitle(e.target.value)} required 
                      />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-sm text-gray-400 mb-1">Categoria</label>
                          <select 
                            className="w-full bg-black border border-gray-700 p-2 rounded text-white"
                            value={category}
                            onChange={(e) => setCategory(e.target.value as ContentCategory)}
                          >
                              {Object.values(ContentCategory).map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                      </div>
                       <div>
                          <label className="block text-sm text-gray-400 mb-1">Duração Total / Média</label>
                          <input 
                            className="w-full bg-black border border-gray-700 p-2 rounded text-white"
                            placeholder="Ex: 1h 30m ou 24min/ep"
                            value={duration} onChange={e => setDuration(e.target.value)} required 
                          />
                      </div>
                  </div>
                   <div>
                      <label className="block text-sm text-gray-400 mb-1">Data de Lançamento</label>
                      <input 
                        type="date"
                        className="w-full bg-black border border-gray-700 p-2 rounded text-white"
                        value={releaseDate} onChange={e => setReleaseDate(e.target.value)} required 
                      />
                  </div>
                  <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm text-gray-400">Descrição</label>
                        <button 
                            type="button" 
                            onClick={handleAI} 
                            disabled={isGenerating}
                            className="text-xs flex items-center gap-1 text-primary hover:text-white disabled:opacity-50"
                        >
                            <Wand2 size={12} /> {isGenerating ? 'Gerando...' : 'Gerar com IA'}
                        </button>
                      </div>
                      <textarea 
                        className="w-full bg-black border border-gray-700 p-2 rounded text-white h-24"
                        value={description} onChange={e => setDescription(e.target.value)} required 
                      />
                  </div>
                  <div>
                      <label className="block text-sm text-gray-400 mb-1">Capa (Imagem)</label>
                      <input type="file" accept="image/*" onChange={e => setCoverFile(e.target.files?.[0] || null)} className="text-sm" required />
                  </div>

                  {/* MEDIA INPUTS */}
                  {contentType === 'SINGLE' ? (
                      <div>
                          <label className="block text-sm text-gray-400 mb-1">Vídeo (Arquivo)</label>
                          <input type="file" accept="video/*" onChange={e => setVideoFile(e.target.files?.[0] || null)} className="text-sm" required />
                      </div>
                  ) : (
                      <div className="border border-gray-800 rounded p-4 bg-black/20">
                          <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
                              <FolderPlus size={16} /> Gerenciar Temporadas e Episódios
                          </h3>
                          <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                              {seasons.map((season, sIdx) => (
                                  <div key={season.id} className="bg-surface p-2 rounded border border-gray-700">
                                      <div className="flex justify-between items-center mb-2">
                                          <span className="text-xs font-bold uppercase text-gray-400">Temporada {season.number}</span>
                                          <button type="button" onClick={() => addEpisode(season.id)} className="text-xs flex items-center gap-1 bg-gray-700 px-2 py-1 rounded hover:bg-gray-600">
                                              <Plus size={12} /> Add Ep
                                          </button>
                                      </div>
                                      <div className="space-y-2">
                                          {season.episodes.map((ep, eIdx) => (
                                              <div key={ep.id} className="flex flex-col gap-1 bg-black p-2 rounded">
                                                  <input 
                                                      className="bg-transparent text-xs border-b border-gray-800 outline-none p-1"
                                                      placeholder="Título do Episódio"
                                                      value={ep.title}
                                                      onChange={(e) => updateEpisodeTitle(season.id, ep.id, e.target.value)}
                                                  />
                                                  <div className="flex items-center gap-2">
                                                      <PlayCircle size={12} className="text-gray-500" />
                                                      <input 
                                                        type="file" 
                                                        accept="video/*" 
                                                        className="text-[10px] text-gray-400" 
                                                        onChange={(e) => {
                                                            if (e.target.files?.[0]) updateEpisodeVideo(season.id, ep.id, e.target.files[0]);
                                                        }}
                                                      />
                                                  </div>
                                              </div>
                                          ))}
                                          {season.episodes.length === 0 && <p className="text-[10px] text-gray-600 text-center">Nenhum episódio</p>}
                                      </div>
                                  </div>
                              ))}
                          </div>
                          <button type="button" onClick={addSeason} className="w-full mt-2 py-1 bg-gray-800 text-xs rounded hover:bg-gray-700">
                              + Nova Temporada
                          </button>
                      </div>
                  )}

                  <button type="submit" className="w-full bg-green-600 hover:bg-green-700 py-3 rounded font-bold transition">Publicar</button>
              </form>
          </div>

          {/* Manage Posts & Users Section */}
          <div className="bg-surface p-6 rounded-lg max-h-[800px] overflow-y-auto">
               <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Gerenciar Postagens</h2>
               <ul className="space-y-2">
                   {posts.map(p => (
                       <li key={p.id} className="flex justify-between items-center bg-black/30 p-2 rounded">
                           <div className="flex flex-col w-2/3">
                               <span className="truncate text-sm font-medium">{p.title}</span>
                               <span className="text-[10px] text-gray-500">{p.contentType === 'SERIES' ? 'Série/Anime' : 'Filme'}</span>
                           </div>
                           <button onClick={() => removePost(p.id)} className="text-red-500 hover:text-white">
                               <Trash2 size={16} />
                           </button>
                       </li>
                   ))}
               </ul>

               {/* All Users List */}
               <h2 className="text-xl font-semibold mt-8 mb-4 border-b border-gray-700 pb-2">Lista de Usuários Cadastrados</h2>
               <ul className="space-y-2">
                   {allUsers.filter(u => u.role !== UserRole.ADMIN).map(user => (
                       <li key={user.id} className="flex justify-between items-center bg-black/30 p-3 rounded">
                           <div className="flex items-center gap-3">
                               <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full object-cover" />
                               <div>
                                   <div className="font-bold text-sm">{user.username}</div>
                                   <div className="text-xs text-gray-500">{user.role === UserRole.GUEST ? 'Convidado' : 'Membro'}</div>
                               </div>
                           </div>
                           <button 
                                onClick={() => navigate(`/chat/${user.id}`)}
                                className="bg-blue-900/50 hover:bg-blue-800 text-blue-200 p-2 rounded-full transition"
                                title="Enviar Mensagem"
                           >
                               <Send size={14} />
                           </button>
                       </li>
                   ))}
                   {allUsers.filter(u => u.role !== UserRole.ADMIN).length === 0 && (
                       <p className="text-gray-500 text-sm text-center">Nenhum usuário cadastrado.</p>
                   )}
               </ul>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* AI SYSTEM UPDATER */}
            <div className="bg-surface p-6 rounded-lg border border-gray-700 h-[500px] flex flex-col relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                    <Bot size={120} />
                </div>
                <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2 flex items-center gap-2 relative z-10">
                    <Terminal className="text-green-500" /> Desenvolvedor IA / Atualizador
                </h2>
                
                <div className="flex-1 bg-black/50 border border-gray-800 rounded p-4 mb-4 overflow-y-auto relative z-10 font-mono text-xs">
                    <div className="mb-4 text-green-500">
                        > Sistema StreamVerse v1.0 online...<br/>
                        > Conectado ao módulo de desenvolvimento.<br/>
                        > Digite as instruções de atualização abaixo.<br/>
                    </div>
                    {systemLogs.map(log => (
                        <div key={log.id} className="mb-2">
                            <span className="text-gray-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span> <span className="text-white">{log.instruction}</span>
                            <br/>
                            <span className="text-green-400">>> ATUALIZAÇÃO APLICADA COM SUCESSO.</span>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleSystemUpdate} className="relative z-10 flex gap-2">
                    <input 
                        className="flex-1 bg-black border border-gray-700 rounded p-3 text-white outline-none focus:border-green-500 font-mono text-sm"
                        placeholder="Ex: Crie uma nova aba de filmes..."
                        value={updateInstruction}
                        onChange={e => setUpdateInstruction(e.target.value)}
                    />
                    <button type="submit" className="bg-green-700 hover:bg-green-600 text-white px-6 rounded font-bold flex items-center gap-2">
                        <Bot size={18} /> ATUALIZAR
                    </button>
                </form>
            </div>

            {/* PRIVATE CHAT PERMISSIONS SECTION */}
            <div className="bg-surface p-6 rounded-lg border border-gray-700 h-[500px] overflow-y-auto">
                <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                    <UserIcon className="text-blue-500" /> Solicitações de Chat Privado
                </h2>

                <div className="space-y-4">
                    {pendingChatRequests.length === 0 && <p className="text-gray-500 text-center">Nenhuma solicitação pendente.</p>}
                    
                    {pendingChatRequests.map(req => {
                        const requester = allUsers.find(u => u.id === req.userId);
                        if (!requester) return null;

                        return (
                            <div key={req.userId} className="bg-black/40 border border-gray-800 rounded-lg p-4 flex gap-4 items-start">
                                <img src={requester.avatar} alt={requester.username} className="w-12 h-12 rounded-full object-cover" />
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-bold text-lg">{requester.username}</h3>
                                        <span className="text-xs text-blue-400 bg-blue-900/20 px-2 py-0.5 rounded">Quer conversar</span>
                                    </div>
                                    <div className="bg-surface p-2 rounded mt-2 text-sm text-gray-300 italic">
                                        "{req.initialMessage}"
                                    </div>
                                    <div className="flex gap-2 mt-4">
                                        <button 
                                            onClick={() => respondToChatRequest(req.userId, true)}
                                            className="flex-1 bg-green-600 hover:bg-green-700 py-1.5 rounded text-sm font-bold flex items-center justify-center gap-1"
                                        >
                                            <CheckCircle size={14} /> Sim
                                        </button>
                                        <button 
                                            onClick={() => respondToChatRequest(req.userId, false)}
                                            className="flex-1 bg-red-800 hover:bg-red-900 py-1.5 rounded text-sm font-bold flex items-center justify-center gap-1"
                                        >
                                            <XCircle size={14} /> Não
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
      </div>

      {/* Approval Overlay / Modal (Existing) */}
      {firstPending && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md">
              <div className="bg-surface border border-gray-700 p-8 rounded-2xl shadow-2xl flex flex-col items-center max-w-sm w-full animate-in fade-in zoom-in duration-300">
                  <h3 className="text-2xl font-bold mb-6 text-white">Solicitação de Cadastro</h3>
                  
                  <div className="relative mb-4">
                      <img 
                        src={firstPending.avatar} 
                        alt={firstPending.username} 
                        className="w-32 h-32 rounded-full object-cover border-4 border-primary"
                      />
                      <div className="absolute bottom-0 right-0 bg-yellow-500 w-6 h-6 rounded-full border-2 border-surface animate-pulse"></div>
                  </div>
                  
                  <h4 className="text-xl font-bold text-white mb-1">{firstPending.username}</h4>
                  <p className="text-gray-400 text-sm mb-8">{firstPending.email}</p>

                  <div className="flex gap-4 w-full">
                      <button 
                        onClick={() => rejectUser(firstPending.id)} 
                        className="flex-1 bg-red-900/50 hover:bg-red-900 text-red-200 py-3 rounded-lg font-bold transition flex items-center justify-center gap-2 border border-red-800"
                      >
                          <XCircle size={20} /> Recusar
                      </button>
                      <button 
                        onClick={() => approveUser(firstPending.id)} 
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold transition flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(34,197,94,0.5)]"
                      >
                          <CheckCircle size={20} /> Aprovar
                      </button>
                  </div>
              </div>
          </div>
      )}

    </Layout>
  );
};
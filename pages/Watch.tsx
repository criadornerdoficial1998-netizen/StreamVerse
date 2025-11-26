import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Heart, Send, Eye } from 'lucide-react';

export const Watch: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { posts, comments, addComment, toggleLike, incrementView } = useData();
  const { currentUser, allUsers } = useAuth();
  const [commentText, setCommentText] = useState('');

  const post = posts.find(p => p.id === id);
  const postComments = comments.filter(c => c.postId === id).sort((a, b) => b.timestamp - a.timestamp);

  useEffect(() => {
    if (id) {
        incrementView(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!post) return <Layout><div>Post not found</div></Layout>;

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !commentText.trim()) return;

    addComment({
      id: `comment-${Date.now()}`,
      postId: post.id,
      userId: currentUser.id,
      text: commentText,
      timestamp: Date.now()
    });
    setCommentText('');
  };

  const getUserDetails = (userId: string) => allUsers.find(u => u.id === userId);

  return (
    <Layout>
      <button onClick={() => navigate('/feed')} className="flex items-center gap-2 text-gray-400 hover:text-white mb-4">
        <ArrowLeft size={20} /> Voltar ao Feed
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content (Video & Details) */}
        <div className="lg:col-span-2">
          <div className="bg-black rounded-lg overflow-hidden shadow-2xl mb-6 border border-gray-800">
             {/* Mock Video Player */}
             <video controls className="w-full aspect-video" poster={post.coverImage}>
                 <source src={post.videoUrl} type="video/mp4" />
                 Seu navegador não suporta vídeos.
             </video>
          </div>

          <div className="bg-surface p-6 rounded-lg">
            <h1 className="text-3xl font-bold mb-2">{post.title}</h1>
            
            <div className="flex items-center gap-4 text-sm text-gray-400 mb-6">
               <span className="bg-primary text-white px-2 py-0.5 rounded text-xs">{post.category}</span>
               <span>{post.releaseDate}</span>
               <span>{post.duration}</span>
               <span className="flex items-center gap-1"><Eye size={14}/> {post.views || 0} views</span>
            </div>

            <p className="text-gray-300 mb-6 leading-relaxed">
                {post.description}
            </p>

            <div className="flex items-center gap-4 border-t border-gray-700 pt-4">
                 <button 
                    onClick={() => currentUser && toggleLike(post.id, currentUser.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${
                        currentUser && post.likes.includes(currentUser.id) 
                        ? 'bg-red-500/20 text-red-500' 
                        : 'bg-gray-800 text-white hover:bg-gray-700'
                    }`}
                >
                    <Heart size={20} fill={currentUser && post.likes.includes(currentUser.id) ? "currentColor" : "none"} />
                    {post.likes.length} Curtidas
                </button>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="bg-surface p-6 rounded-lg h-fit">
            <h3 className="text-xl font-bold mb-4">Comentários ({postComments.length})</h3>
            
            {/* Add Comment */}
            {currentUser ? (
                <form onSubmit={handleComment} className="flex gap-2 mb-6">
                    <img src={currentUser.avatar} alt="Me" className="w-10 h-10 rounded-full object-cover" />
                    <div className="flex-1 relative">
                        <input 
                            type="text" 
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Adicione um comentário..."
                            className="w-full bg-gray-900 rounded-full py-2 px-4 pr-10 border border-gray-700 focus:border-primary outline-none"
                        />
                        <button type="submit" className="absolute right-2 top-2 text-primary hover:text-white">
                            <Send size={18} />
                        </button>
                    </div>
                </form>
            ) : (
                <p className="text-sm text-gray-500 mb-4">Faça login para comentar.</p>
            )}

            {/* List */}
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {postComments.map(comment => {
                    const author = getUserDetails(comment.userId);
                    return (
                        <div key={comment.id} className="flex gap-3 items-start">
                            <div className="relative group cursor-pointer" onClick={() => navigate(`/chat/${comment.userId}`)}>
                                <img src={author?.avatar || 'https://via.placeholder.com/40'} alt="User" className="w-10 h-10 rounded-full object-cover" />
                                <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px]">Chat</div>
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-sm">{author?.username || 'Usuário Desconhecido'}</span>
                                    <span className="text-xs text-gray-500">{new Date(comment.timestamp).toLocaleDateString()}</span>
                                </div>
                                <p className="text-sm text-gray-300 mt-1">{comment.text}</p>
                            </div>
                        </div>
                    );
                })}
                {postComments.length === 0 && <p className="text-gray-500 text-center text-sm">Seja o primeiro a comentar!</p>}
            </div>
        </div>
      </div>
    </Layout>
  );
};

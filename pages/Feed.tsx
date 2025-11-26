import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Play, Heart, MessageCircle, Share2, Clock } from 'lucide-react';
import { ContentCategory, UserRole } from '../types';

export const Feed: React.FC = () => {
  const { posts, toggleLike, comments } = useData();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');

  const filteredPosts = selectedCategory === 'Todos' 
    ? posts 
    : posts.filter(p => p.category === selectedCategory);

  const handleShare = (title: string) => {
      // Dummy share
      alert(`Link copiado: Compartilhe "${title}" com seus amigos!`);
  };

  const getCommentCount = (postId: string) => comments.filter(c => c.postId === postId).length;

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">Lançamentos Recentes</h1>
        
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {['Todos', ...Object.values(ContentCategory)].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1 rounded-full text-sm whitespace-nowrap transition ${
                selectedCategory === cat 
                ? 'bg-primary text-white' 
                : 'bg-surface text-gray-300 hover:bg-gray-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredPosts.map(post => (
          <div key={post.id} className="bg-surface rounded-lg overflow-hidden shadow-lg group hover:scale-[1.02] transition duration-300 flex flex-col">
            <div className="relative aspect-video">
              <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <button 
                    onClick={() => navigate(`/watch/${post.id}`)}
                    className="bg-primary p-3 rounded-full text-white transform hover:scale-110 transition"
                >
                    <Play fill="white" size={24} />
                </button>
              </div>
              <span className="absolute bottom-2 right-2 bg-black/70 px-2 py-0.5 rounded text-xs">
                {post.duration}
              </span>
            </div>

            <div className="p-4 flex flex-col flex-1">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg leading-tight line-clamp-1">{post.title}</h3>
                <span className="text-[10px] bg-gray-700 px-2 py-0.5 rounded text-gray-300">{post.category}</span>
              </div>
              
              <p className="text-gray-400 text-sm line-clamp-2 mb-4 flex-1">
                {post.description}
              </p>

              <div className="flex items-center justify-between text-gray-400 text-sm mt-auto pt-4 border-t border-gray-800">
                <div className="flex gap-4">
                    <button 
                        onClick={() => currentUser && toggleLike(post.id, currentUser.id)}
                        className={`flex items-center gap-1 hover:text-red-500 ${currentUser && post.likes.includes(currentUser.id) ? 'text-red-500' : ''}`}
                    >
                        <Heart size={16} fill={currentUser && post.likes.includes(currentUser.id) ? "currentColor" : "none"} />
                        {post.likes.length}
                    </button>
                    <button onClick={() => navigate(`/watch/${post.id}`)} className="flex items-center gap-1 hover:text-white">
                        <MessageCircle size={16} />
                        {getCommentCount(post.id)}
                    </button>
                </div>
                <button onClick={() => handleShare(post.title)} className="hover:text-primary">
                    <Share2 size={16} />
                </button>
              </div>
              <div className="mt-2 text-xs text-gray-600 flex justify-between">
                 <span>{post.views || 0} visualizações</span>
                 <span>{new Date(post.timestamp).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {filteredPosts.length === 0 && (
          <div className="text-center text-gray-500 mt-20">
              <p>Nenhuma publicação nesta categoria ainda.</p>
          </div>
      )}
    </Layout>
  );
};

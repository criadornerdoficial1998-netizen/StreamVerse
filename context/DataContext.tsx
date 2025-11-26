import React, { createContext, useContext, useState, useEffect } from 'react';
import { Post, Comment, Message, ContentCategory } from '../types';
import { 
    getPosts, savePost, deletePost, 
    getComments, saveComment, 
    getMessages, saveMessage 
} from '../services/storageService';

interface DataContextType {
  posts: Post[];
  comments: Comment[];
  messages: Message[];
  addPost: (post: Post) => void;
  removePost: (id: string) => void;
  toggleLike: (postId: string, userId: string) => void;
  addComment: (comment: Comment) => void;
  sendMessage: (msg: Message) => void;
  refreshData: () => void;
  incrementView: (postId: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);

  const refreshData = () => {
    setPosts(getPosts());
    setComments(getComments());
    setMessages(getMessages());
  };

  useEffect(() => {
    refreshData();
    // Poll for messages/comments update
    const interval = setInterval(refreshData, 5000);
    return () => clearInterval(interval);
  }, []);

  const addPost = (post: Post) => {
    savePost(post);
    refreshData();
  };

  const removePost = (id: string) => {
    deletePost(id);
    refreshData();
  };

  const toggleLike = (postId: string, userId: string) => {
    const allPosts = getPosts();
    const post = allPosts.find(p => p.id === postId);
    if (post) {
      if (post.likes.includes(userId)) {
        post.likes = post.likes.filter(id => id !== userId);
      } else {
        post.likes.push(userId);
      }
      savePost(post);
      refreshData();
    }
  };

  const addComment = (comment: Comment) => {
    saveComment(comment);
    refreshData();
  };

  const sendMessage = (msg: Message) => {
    saveMessage(msg);
    refreshData();
  };

  const incrementView = (postId: string) => {
      const allPosts = getPosts();
      const post = allPosts.find(p => p.id === postId);
      if (post) {
          post.views = (post.views || 0) + 1;
          savePost(post);
          refreshData();
      }
  };

  return (
    <DataContext.Provider value={{ 
        posts, comments, messages, 
        addPost, removePost, toggleLike, addComment, sendMessage, refreshData, incrementView 
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used within DataProvider");
  return context;
};

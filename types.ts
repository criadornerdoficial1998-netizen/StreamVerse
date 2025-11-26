export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
  GUEST = 'GUEST'
}

export enum ContentCategory {
  MOVIE = 'Filme',
  SERIES = 'Série',
  ANIME = 'Anime',
  CARTOON = 'Desenho',
  DORAMA = 'Dorama'
}

export interface User {
  id: string;
  username: string;
  email?: string;
  avatar?: string; // Base64 or URL
  role: UserRole;
  createdAt: number;
  isPermanent: boolean; // Kept for legacy/admin logic, but standard users rely on inactivity
  isOnline: boolean;
  lastSeen: number;
  password?: string;
  pendingApproval?: boolean;
  rejectedUntil?: number;
  isRejected?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  timestamp: number;
}

export interface Episode {
  id: string;
  title: string;
  videoUrl: string; // Blob URL
}

export interface Season {
  id: string;
  number: number;
  episodes: Episode[];
}

export interface Post {
  id: string;
  title: string;
  description: string;
  category: ContentCategory;
  coverImage: string;
  videoUrl?: string; // For Movies
  contentType: 'SINGLE' | 'SERIES';
  seasons?: Season[]; // For Series
  duration: string;
  releaseDate: string;
  timestamp: number;
  likes: string[];
  views: number;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: number;
}

export interface SystemUpdateLog {
  id: string;
  instruction: string;
  timestamp: number;
  status: 'PENDING' | 'COMPLETED';
}

export interface ChatPermission {
  userId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  initialMessage: string;
  rejectedUntil?: number;
}

export interface CloudSettings {
    cloudId: string;
    lastSync: number;
    connected: boolean;
}
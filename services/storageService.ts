import { User, Post, Comment, Message, UserRole, ChatPermission, SystemUpdateLog, CloudSettings } from '../types';

const USERS_KEY = 'streamverse_users';
const POSTS_KEY = 'streamverse_posts';
const COMMENTS_KEY = 'streamverse_comments';
const MESSAGES_KEY = 'streamverse_messages';
const GUEST_COUNT_KEY = 'streamverse_guest_count';
const SYSTEM_LOGS_KEY = 'streamverse_system_logs';
const CHAT_PERMISSIONS_KEY = 'streamverse_chat_permissions';
const CLOUD_SETTINGS_KEY = 'streamverse_cloud_settings';

// API Configuration for JSONBlob (Free public JSON storage)
const CLOUD_API_URL = 'https://jsonblob.com/api/jsonBlob';

// Initialize storage and clean duplicates
export const initStorage = () => {
  let users = getUsers();
  
  // --- CLEANUP DUPLICATES ---
  const uniqueEmails = new Set<string>();
  const cleanedUsers: User[] = [];
  let hasDuplicates = false;

  users.forEach(user => {
      if (user.role === UserRole.GUEST || !user.email) {
          cleanedUsers.push(user);
      } else {
          const normalizedEmail = user.email.toLowerCase().trim();
          if (uniqueEmails.has(normalizedEmail)) {
              hasDuplicates = true;
          } else {
              uniqueEmails.add(normalizedEmail);
              user.email = normalizedEmail;
              cleanedUsers.push(user);
          }
      }
  });

  if (hasDuplicates) {
      localStorage.setItem(USERS_KEY, JSON.stringify(cleanedUsers));
      users = cleanedUsers;
      console.log("Cleaned up duplicate accounts.");
  }

  // --- ENSURE ADMIN EXISTS ---
  const adminExists = users.find(u => u.role === UserRole.ADMIN);
  if (!adminExists) {
    const adminUser: User = {
      id: 'admin-01',
      username: 'Administrador',
      email: 'admin@admin.com',
      password: 'admin',
      role: UserRole.ADMIN,
      isPermanent: true,
      createdAt: Date.now(),
      isOnline: false,
      lastSeen: Date.now(),
      avatar: 'https://ui-avatars.com/api/?name=Admin&background=e50914&color=fff'
    };
    cleanedUsers.push(adminUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(cleanedUsers));
  }
};

// --- User Operations ---

export const getUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveUser = (user: User) => {
  const users = getUsers();
  if (user.email) {
      user.email = user.email.toLowerCase().trim();
  }

  const index = users.findIndex(u => u.id === user.id);
  
  if (index >= 0) {
    users[index] = user;
  } else {
    if (user.email) {
        const duplicate = users.find(u => u.email === user.email);
        if (duplicate) return;
    }
    users.push(user);
  }
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const findUserByEmail = (email: string): User | undefined => {
    const users = getUsers();
    const normalized = email.toLowerCase().trim();
    return users.find(u => u.email === normalized);
};

export const getGuestCount = (): number => {
  return parseInt(localStorage.getItem(GUEST_COUNT_KEY) || '0');
};

export const incrementGuestCount = (): number => {
  const count = getGuestCount() + 1;
  localStorage.setItem(GUEST_COUNT_KEY, count.toString());
  return count;
};

// --- Post Operations ---

export const getPosts = (): Post[] => {
  const data = localStorage.getItem(POSTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const savePost = (post: Post) => {
  const posts = getPosts();
  const index = posts.findIndex(p => p.id === post.id);
  if (index >= 0) {
    posts[index] = post;
  } else {
    posts.unshift(post); // Newest first
  }
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
};

export const deletePost = (postId: string) => {
  const posts = getPosts().filter(p => p.id !== postId);
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
};

// --- Comment Operations ---

export const getComments = (): Comment[] => {
  const data = localStorage.getItem(COMMENTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveComment = (comment: Comment) => {
  const comments = getComments();
  comments.push(comment);
  localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments));
};

// --- Message Operations (Temporary 24h) ---

export const getMessages = (): Message[] => {
  const data = localStorage.getItem(MESSAGES_KEY);
  const messages: Message[] = data ? JSON.parse(data) : [];
  const oneDay = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const activeMessages = messages.filter(m => now - m.timestamp < oneDay);
  
  if (activeMessages.length !== messages.length) {
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(activeMessages));
  }
  return activeMessages;
};

export const saveMessage = (msg: Message) => {
  const msgs = getMessages();
  msgs.push(msg);
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(msgs));
};

// --- System Update Logs Operations ---

export const getSystemLogs = (): SystemUpdateLog[] => {
  const data = localStorage.getItem(SYSTEM_LOGS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSystemLog = (log: SystemUpdateLog) => {
  const logs = getSystemLogs();
  logs.push(log);
  localStorage.setItem(SYSTEM_LOGS_KEY, JSON.stringify(logs));
};

// --- Chat Permission Operations ---

export const getChatPermissions = (): ChatPermission[] => {
  const data = localStorage.getItem(CHAT_PERMISSIONS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveChatPermission = (permission: ChatPermission) => {
  const perms = getChatPermissions();
  const index = perms.findIndex(p => p.userId === permission.userId);
  if (index >= 0) {
    perms[index] = permission;
  } else {
    perms.push(permission);
  }
  localStorage.setItem(CHAT_PERMISSIONS_KEY, JSON.stringify(perms));
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

// --- CLOUD SYNC OPERATIONS (REAL API) ---

export const getCloudSettings = (): CloudSettings | null => {
    const data = localStorage.getItem(CLOUD_SETTINGS_KEY);
    return data ? JSON.parse(data) : null;
};

export const saveCloudSettings = (settings: CloudSettings) => {
    localStorage.setItem(CLOUD_SETTINGS_KEY, JSON.stringify(settings));
};

const gatherAllData = () => {
    return {
        users: getUsers(),
        posts: getPosts(),
        comments: getComments(),
        messages: getMessages(),
        chatPermissions: getChatPermissions(),
        systemLogs: getSystemLogs(),
        guestCount: getGuestCount(),
        timestamp: Date.now()
    };
};

// 1. Create a new Cloud Bucket
export const createCloudStorage = async (): Promise<string | null> => {
    const data = gatherAllData();
    
    // Check approximate size (browsers might crash stringifying huge data, but basic check helps)
    try {
        const payload = JSON.stringify(data);
        if (payload.length > 5000000) { // Approx 5MB
            console.warn("Payload likely too large for free tier JSONBlob");
        }

        const response = await fetch(CLOUD_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: payload
        });

        if (response.ok) {
            // Check for Location header in standard and lowercase forms
            const location = response.headers.get('Location') || response.headers.get('location');
            if (location) {
                // Extract UUID from location URL
                const uuid = location.split('/').pop();
                return uuid || null;
            } else {
                 console.error("No Location header received from JSONBlob");
                 return null;
            }
        } else {
            console.error("Cloud Create Failed", response.status, response.statusText);
            return null;
        }
    } catch (e) {
        console.error("Cloud Create Error", e);
        return null;
    }
};

// 2. Fetch data from Cloud and Replace Local
export const fetchFromCloud = async (cloudId: string): Promise<boolean> => {
    try {
        const response = await fetch(`${CLOUD_API_URL}/${cloudId}`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
            const data = await response.json();
            if (data.users) {
                // Bulk Update LocalStorage
                localStorage.setItem(USERS_KEY, JSON.stringify(data.users));
                localStorage.setItem(POSTS_KEY, JSON.stringify(data.posts || []));
                localStorage.setItem(COMMENTS_KEY, JSON.stringify(data.comments || []));
                localStorage.setItem(MESSAGES_KEY, JSON.stringify(data.messages || []));
                localStorage.setItem(CHAT_PERMISSIONS_KEY, JSON.stringify(data.chatPermissions || []));
                localStorage.setItem(SYSTEM_LOGS_KEY, JSON.stringify(data.systemLogs || []));
                if (data.guestCount) localStorage.setItem(GUEST_COUNT_KEY, data.guestCount);
                return true;
            }
        }
        return false;
    } catch (e) {
        console.error("Cloud Fetch Error", e);
        return false;
    }
};

// 3. Update Cloud (Push)
export const updateCloud = async (cloudId: string): Promise<boolean> => {
    const data = gatherAllData();
    try {
        const response = await fetch(`${CLOUD_API_URL}/${cloudId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(data)
        });
        return response.ok;
    } catch (e) {
        console.error("Cloud Push Error", e);
        return false;
    }
};

// --- LEGACY MANUAL EXPORT (Still useful for backups) ---

export const exportDatabase = (): string => {
    return JSON.stringify(gatherAllData());
};

export const importDatabase = (jsonString: string): boolean => {
    try {
        const data = JSON.parse(jsonString);
        if (data.users) localStorage.setItem(USERS_KEY, JSON.stringify(data.users));
        if (data.posts) localStorage.setItem(POSTS_KEY, JSON.stringify(data.posts));
        if (data.comments) localStorage.setItem(COMMENTS_KEY, JSON.stringify(data.comments));
        if (data.messages) localStorage.setItem(MESSAGES_KEY, JSON.stringify(data.messages));
        if (data.chatPermissions) localStorage.setItem(CHAT_PERMISSIONS_KEY, JSON.stringify(data.chatPermissions));
        if (data.systemLogs) localStorage.setItem(SYSTEM_LOGS_KEY, JSON.stringify(data.systemLogs));
        if (data.guestCount) localStorage.setItem(GUEST_COUNT_KEY, data.guestCount);
        return true;
    } catch (e) {
        console.error("Import Error", e);
        return false;
    }
};
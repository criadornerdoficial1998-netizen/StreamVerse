import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, ChatPermission, SystemUpdateLog, CloudSettings } from '../types';
import { 
    getUsers, saveUser, initStorage,
    getChatPermissions, saveChatPermission,
    findUserByEmail,
    getSystemLogs, saveSystemLog,
    exportDatabase, importDatabase,
    getCloudSettings, saveCloudSettings, createCloudStorage, updateCloud, fetchFromCloud
} from '../services/storageService';

interface AuthContextType {
  currentUser: User | null;
  login: (email: string, pass: string) => { success: boolean; message?: string };
  loginAsGuest: (customName: string) => void;
  register: (user: Partial<User>) => void;
  logout: (skipSave?: boolean) => void;
  updateUser: (user: User) => void;
  requestPermanent: () => void;
  approveUser: (userId: string) => void;
  rejectUser: (userId: string) => void;
  ackRejection: (userId: string) => void;
  deleteAccount: () => void;
  allUsers: User[];
  
  // Password Reset
  verifyEmail: (email: string) => boolean;
  resetPassword: (email: string, newPass: string) => void;

  // System Update (AI)
  isUpdating: boolean;
  triggerSystemUpdate: (instruction: string) => void;
  systemLogs: SystemUpdateLog[];

  // Admin Chat Permissions
  chatPermissions: ChatPermission[];
  requestAdminChat: (message: string) => void;
  respondToChatRequest: (userId: string, approved: boolean) => void;

  // Database Sync
  exportData: () => string;
  importData: (json: string) => boolean;

  // Cloud Auto-Sync
  cloudSettings: CloudSettings | null;
  connectToCloud: (id: string) => Promise<boolean>;
  initializeCloud: () => Promise<string | null>;
  syncNow: () => Promise<void>;
  generateAccessCode: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [chatPermissions, setChatPermissions] = useState<ChatPermission[]>([]);
  
  // System Update State
  const [isUpdating, setIsUpdating] = useState(false);
  const [systemLogs, setSystemLogs] = useState<SystemUpdateLog[]>([]);

  // Cloud State
  const [cloudSettings, setCloudSettings] = useState<CloudSettings | null>(null);

  // Initialize
  useEffect(() => {
    initStorage();
    const settings = getCloudSettings();
    setCloudSettings(settings);
    
    // Initial Data Load
    cleanupInactiveUsers();
    refreshUsers();
    refreshPermissions();
    setSystemLogs(getSystemLogs());

    // If Cloud Configured, fetch latest on startup
    if (settings?.cloudId) {
        fetchFromCloud(settings.cloudId).then(success => {
            if (success) {
                console.log("Synced from Cloud on startup");
                refreshUsers();
                refreshPermissions();
                setSystemLogs(getSystemLogs());
            }
        });
    }
    
    // Check session validity from LOCAL STORAGE
    const sessionUser = JSON.parse(localStorage.getItem('streamverse_session') || 'null');
    if (sessionUser) {
        const users = getUsers();
        const validUser = users.find(u => u.id === sessionUser.id);
        if (validUser) {
             validateAndSetUser(validUser);
        } else {
             logout(true); 
        }
    }
    
    const interval = setInterval(() => {
       cleanupInactiveUsers();
       refreshUsers();
       refreshPermissions();
       setSystemLogs(getSystemLogs());
       // Periodic Cloud Sync (Pull)
       if (cloudSettings?.cloudId) {
           syncNow(); 
       }
    }, 5000); 
    
    return () => clearInterval(interval);
  }, []);

  // --- AUTO SYNC EFFECT ---
  // Whenever important data changes locally, push to cloud if connected
  useEffect(() => {
     if (cloudSettings?.cloudId && cloudSettings.connected) {
         const timeout = setTimeout(() => {
             updateCloud(cloudSettings.cloudId).then(ok => {
                 if (ok) console.log("Auto-synced to cloud");
             });
         }, 1000); // Debounce 1s
         return () => clearTimeout(timeout);
     }
  }, [allUsers, chatPermissions, systemLogs, cloudSettings]);

  const refreshUsers = () => {
      const users = getUsers();
      setAllUsers(users);
  };

  const refreshPermissions = () => {
      setChatPermissions(getChatPermissions());
  }

  const cleanupInactiveUsers = () => {
      const users = getUsers();
      const now = Date.now();
      const thirtyDays = 30 * 24 * 60 * 60 * 1000;
      const sevenDays = 7 * 24 * 60 * 60 * 1000;

      let changed = false;
      const activeUsers = users.filter(u => {
          if (u.isPermanent || u.role === UserRole.ADMIN) return true;
          
          const inactiveTime = now - u.lastSeen;
          
          if (u.role === UserRole.GUEST && inactiveTime > sevenDays) {
              changed = true;
              return false;
          }

          if (u.role === UserRole.USER && inactiveTime > thirtyDays) {
              changed = true;
              return false;
          }
          
          return true;
      });

      if (changed) {
          localStorage.setItem('streamverse_users', JSON.stringify(activeUsers));
          if (currentUser && !activeUsers.find(u => u.id === currentUser.id)) {
              logout();
              alert("Sua conta foi removida por inatividade.");
          }
      }
  };

  const validateAndSetUser = (user: User) => {
     const now = Date.now();
     const thirtyDays = 30 * 24 * 60 * 60 * 1000;
     const sevenDays = 7 * 24 * 60 * 60 * 1000;
     const inactiveTime = now - user.lastSeen;

     if (!user.isPermanent && user.role !== UserRole.ADMIN) {
         if (user.role === UserRole.GUEST && inactiveTime > sevenDays) {
             logout();
             alert("Sua conta de convidado expirou por inatividade (7 dias).");
             return;
         }
         if (user.role === UserRole.USER && inactiveTime > thirtyDays) {
             logout();
             alert("Sua conta expirou por inatividade (30 dias).");
             return;
         }
     }
     
     const updatedUser = { ...user, isOnline: true, lastSeen: Date.now() };
     saveUser(updatedUser);
     setCurrentUser(updatedUser);
     localStorage.setItem('streamverse_session', JSON.stringify(updatedUser));
  };

  const login = (email: string, pass: string): { success: boolean; message?: string } => {
    // If cloud is connected, ensure we have latest users before login check
    if (cloudSettings?.cloudId) {
        // Optimistic check first, but sync background
        fetchFromCloud(cloudSettings.cloudId).then(() => refreshUsers());
    }

    cleanupInactiveUsers();
    refreshUsers();
    
    const normalizedEmail = email.toLowerCase().trim();
    const userFound = findUserByEmail(normalizedEmail);
    
    if (!userFound) {
        return { success: false, message: 'Não existe nenhuma conta.' };
    }

    if (userFound.password !== pass) {
        return { success: false, message: 'Senha incorreta.' };
    }

    validateAndSetUser(userFound);
    return { success: true };
  };

  const loginAsGuest = (customName: string) => {
      const guestUser: User = {
          id: `guest-${Date.now()}`,
          username: customName,
          role: UserRole.GUEST,
          isPermanent: false,
          createdAt: Date.now(),
          isOnline: true,
          lastSeen: Date.now(),
          avatar: `https://ui-avatars.com/api/?name=${customName}&background=random`
      };
      saveUser(guestUser);
      validateAndSetUser(guestUser);
  };

  const register = (data: Partial<User>) => {
      const normalizedEmail = data.email?.toLowerCase().trim();
      const existing = findUserByEmail(normalizedEmail || '');
      
      if (existing) {
          alert("Já existe uma conta com este email.");
          return;
      }

      const newUser: User = {
          id: `user-${Date.now()}`,
          username: data.username || 'User',
          email: normalizedEmail,
          password: data.password,
          role: UserRole.USER,
          isPermanent: false,
          createdAt: Date.now(),
          isOnline: true,
          lastSeen: Date.now(),
          avatar: data.avatar || `https://ui-avatars.com/api/?name=${data.username}&background=random`,
          pendingApproval: true 
      };
      
      saveUser(newUser);
      refreshUsers();
  };

  const logout = (skipSave?: boolean) => {
    if (currentUser && !skipSave) {
        const offlineUser = { ...currentUser, isOnline: false, lastSeen: Date.now() };
        saveUser(offlineUser);
    }
    setCurrentUser(null);
    localStorage.removeItem('streamverse_session');
    refreshUsers();
  };

  const updateUser = (user: User) => {
      saveUser(user);
      setCurrentUser(user);
      localStorage.setItem('streamverse_session', JSON.stringify(user));
      refreshUsers();
  };

  const requestPermanent = () => {
  };

  const approveUser = (userId: string) => {
      const users = getUsers();
      const target = users.find(u => u.id === userId);
      if (target) {
          target.pendingApproval = false;
          target.isRejected = false;
          saveUser(target);
          refreshUsers();
      }
  };

  const rejectUser = (userId: string) => {
      const users = getUsers();
      const target = users.find(u => u.id === userId);
      if (target) {
          target.pendingApproval = false;
          target.isRejected = true;
          saveUser(target);
          refreshUsers();
      }
  }

  const ackRejection = (userId: string) => {
      const users = getUsers();
      const newUsers = users.filter(u => u.id !== userId);
      localStorage.setItem('streamverse_users', JSON.stringify(newUsers));
      logout(true);
  }

  const deleteAccount = () => {
      if (!currentUser) return;
      const users = getUsers();
      const newUsers = users.filter(u => u.id !== currentUser.id);
      localStorage.setItem('streamverse_users', JSON.stringify(newUsers));
      logout(true);
  };

  const verifyEmail = (email: string): boolean => {
      const users = getUsers();
      const normalized = email.toLowerCase().trim();
      return users.some(u => u.email === normalized);
  };

  const resetPassword = (email: string, newPass: string) => {
      const users = getUsers();
      const normalized = email.toLowerCase().trim();
      const user = users.find(u => u.email === normalized);
      if (user) {
          user.password = newPass;
          saveUser(user);
          refreshUsers();
      }
  }

  // --- System Update Logic ---

  const triggerSystemUpdate = (instruction: string) => {
      // 1. Log the instruction
      const newLog: SystemUpdateLog = {
          id: `sys-${Date.now()}`,
          instruction,
          timestamp: Date.now(),
          status: 'COMPLETED'
      };
      saveSystemLog(newLog);
      setSystemLogs(getSystemLogs());

      // 2. Trigger Overlay
      setIsUpdating(true);
      setTimeout(() => {
          setIsUpdating(false);
      }, 5000); 
  };

  // --- Chat Permissions Logic ---

  const requestAdminChat = (message: string) => {
      if (!currentUser) return;
      const newPerm: ChatPermission = {
          userId: currentUser.id,
          status: 'PENDING',
          initialMessage: message
      };
      saveChatPermission(newPerm);
      refreshPermissions();
  };

  const respondToChatRequest = (userId: string, approved: boolean) => {
      const perm: ChatPermission = {
          userId: userId,
          status: approved ? 'APPROVED' : 'REJECTED',
          initialMessage: '',
          rejectedUntil: approved ? undefined : Date.now() + (15 * 60 * 1000) 
      };
      saveChatPermission(perm);
      refreshPermissions();
  };

  // --- CLOUD LOGIC ---

  const connectToCloud = async (id: string): Promise<boolean> => {
      const success = await fetchFromCloud(id);
      if (success) {
          const settings: CloudSettings = {
              cloudId: id,
              lastSync: Date.now(),
              connected: true
          };
          saveCloudSettings(settings);
          setCloudSettings(settings);
          refreshUsers();
          setSystemLogs(getSystemLogs());
          return true;
      }
      return false;
  };

  const initializeCloud = async (): Promise<string | null> => {
      const newId = await createCloudStorage();
      if (newId) {
          const settings: CloudSettings = {
              cloudId: newId,
              lastSync: Date.now(),
              connected: true
          };
          saveCloudSettings(settings);
          setCloudSettings(settings);
          return newId;
      }
      return null;
  };

  const syncNow = async () => {
      if (cloudSettings?.cloudId) {
          // 1. Push local changes
          await updateCloud(cloudSettings.cloudId);
          // 2. Pull remote changes (in case another device updated)
          await fetchFromCloud(cloudSettings.cloudId);
          refreshUsers();
          refreshPermissions();
          setSystemLogs(getSystemLogs());
      }
  };

  const generateAccessCode = async (): Promise<string | null> => {
     if (cloudSettings?.cloudId) {
         await syncNow();
         return cloudSettings.cloudId;
     }
     return await initializeCloud();
  };

  const exportData = () => exportDatabase();
  const importData = (json: string) => importDatabase(json);

  return (
    <AuthContext.Provider value={{ 
        currentUser, login, loginAsGuest, register, logout, 
        updateUser, requestPermanent, approveUser, rejectUser, ackRejection, deleteAccount, allUsers,
        verifyEmail, resetPassword,
        chatPermissions, requestAdminChat, respondToChatRequest,
        isUpdating, triggerSystemUpdate, systemLogs,
        exportData, importData,
        cloudSettings, connectToCloud, initializeCloud, syncNow, generateAccessCode
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
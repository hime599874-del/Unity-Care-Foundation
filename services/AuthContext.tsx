import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserStatus } from '../types';
import { db } from './db';

interface AuthContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  adminUser: User | null;
  setAdminUser: (user: User | null) => void;
  isAdmin: boolean;
  isLoading: boolean;
  loadingStep: string;
  isOnline: boolean;
  maintenanceMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingStep, setLoadingStep] = useState('Initializing...');
  const [isOnline, setIsOnline] = useState(db.getIsOnline());
  const [maintenanceMode, setMaintenanceMode] = useState(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('maintenance_mode') === 'true';
    }
    return false;
  });

  const setCurrentUserPersisted = (user: User | null) => {
    setCurrentUser(user);
    if (typeof localStorage !== 'undefined') {
      if (user) {
        localStorage.setItem('current_user_id', user.id);
      } else {
        localStorage.removeItem('current_user_id');
      }
    }
  };

  const setAdminUserPersisted = (user: User | null) => {
    setAdminUser(user);
  };

  useEffect(() => {
    const delay = (ms: number) => new Promise(res => setTimeout(res, ms));
    
    const initAuth = async () => {
      try {
        setLoadingStep('Establishing secure connection...');
        
        // Wait for database to sync initial data
        await db.whenReady();
        
        setLoadingStep('Synchronizing encrypted data...');
        setMaintenanceMode(db.getContactConfig()?.maintenanceMode || false);
        
        setLoadingStep('Verifying session...');
        if (typeof localStorage !== 'undefined') {
          const savedUserId = localStorage.getItem('current_user_id');
          if (savedUserId) {
            const user = await db.getUserAsync(savedUserId);
            if (user && user.status === UserStatus.APPROVED) {
              setCurrentUser(user);
            }
          }
        }
        setLoadingStep('Finalizing setup...');
      } catch (error) {
        console.error("Auth initialization error:", error);
        setLoadingStep('Error initializing app');
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  useEffect(() => {
    const unsubscribe = db.subscribe(() => {
      setIsOnline(db.getIsOnline());
      setMaintenanceMode(db.getContactConfig()?.maintenanceMode || false);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        db.forceCheckMaintenanceMode().then(mode => {
          setMaintenanceMode(mode);
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!currentUser || isLoading) return;

    const unsubscribe = db.subscribe(() => {
      const updatedUser = db.getUser(currentUser.id);
      if (updatedUser) {
        // Update local state if database record changed
        if (JSON.stringify(updatedUser) !== JSON.stringify(currentUser)) {
          setCurrentUser(updatedUser);
        }
      } else {
        // User was removed from database, log them out
        setCurrentUserPersisted(null);
      }
    });

    return unsubscribe;
  }, [currentUser?.id, isLoading]);

  const isAdmin = adminUser?.designation === 'Admin' || 
                  currentUser?.designation === 'Admin' || 
                  currentUser?.canManageRecipients === true;

  // Auto logout if maintenance mode is enabled and user is not admin
  useEffect(() => {
    if (!isLoading && maintenanceMode && currentUser && !isAdmin) {
      setCurrentUserPersisted(null);
    }
  }, [maintenanceMode, currentUser, isAdmin, isLoading]);

  useEffect(() => {
    if (isAdmin && !isLoading) {
      db.cleanupOldData();
    }
  }, [isAdmin, isLoading]);

  return ( (AuthContext.Provider as any) ? (
    <AuthContext.Provider value={{ 
      currentUser, 
      setCurrentUser: setCurrentUserPersisted, 
      adminUser,
      setAdminUser: setAdminUserPersisted,
      isAdmin, 
      isLoading,
      loadingStep,
      isOnline,
      maintenanceMode
    }}>
      {children}
    </AuthContext.Provider>
  ) : null );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

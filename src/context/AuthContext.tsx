import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, testFirestoreConnection } from '../firebase/config';
import {
  fetchUserProfile,
  loginStudent,
  loginWithGoogle,
  logoutUser,
  registerStudent,
  sendPasswordReset,
  updateStudentProfile,
} from '../firebase/services';
import type { UserProfile } from '../types/marketplace';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  connectionOk: boolean;
  refreshProfile: () => Promise<void>;
  register: (params: {
    fullName: string;
    studentId: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  loginGoogle: () => Promise<User>;
  resetPassword: (email: string) => Promise<void>;
  saveProfile: (updates: { fullName: string; studentId: string; phone: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const ADMIN_EMAILS = ['www.ochiengdenis@gmail.com'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [connectionOk, setConnectionOk] = useState(true);

  useEffect(() => {
    testFirestoreConnection().then(setConnectionOk);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const fetched = await fetchUserProfile(firebaseUser.uid);
        setProfile(
          fetched ?? {
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName || 'KUJ Student',
            studentId: '',
            email: firebaseUser.email || '',
            phone: firebaseUser.phoneNumber || '',
            role: ADMIN_EMAILS.includes((firebaseUser.email || '').toLowerCase()) ? 'admin' : 'student',
          }
        );
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const fetched = await fetchUserProfile(auth.currentUser.uid);
    if (fetched) setProfile(fetched);
  };

  const isAdmin = Boolean(
    profile?.role === 'admin' ||
      (user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase()))
  );

  const value: AuthContextValue = {
    user,
    profile,
    authReady,
    isAdmin,
    connectionOk,
    refreshProfile,
    register: async (params) => {
      const created = await registerStudent(params);
      const fetched = await fetchUserProfile(created.uid);
      if (fetched) setProfile(fetched);
      return created;
    },
    login: async (email, password) => {
      return await loginStudent(email, password);
    },
    loginGoogle: async () => {
      return await loginWithGoogle();
    },
    resetPassword: async (email) => {
      await sendPasswordReset(email);
    },
    saveProfile: async (updates) => {
      if (!user) throw new Error('You must be logged in to update your profile.');
      await updateStudentProfile(user.uid, updates);
      setProfile((prev) => ({
        uid: user.uid,
        fullName: updates.fullName.trim() || prev?.fullName || user.displayName || 'KUJ Student',
        studentId: updates.studentId.trim(),
        phone: updates.phone.trim(),
        email: prev?.email || user.email || '',
        role:
          prev?.role ||
          (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase()) ? 'admin' : 'student'),
        createdAt: prev?.createdAt,
      }));
      await refreshProfile();
    },
    logout: async () => {
      await logoutUser();
      setProfile(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

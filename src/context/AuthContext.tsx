import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../constants/office';
import { auth, db, googleProvider, handleFirestoreError, OperationType, parseFriendlyError } from '../firebase';
import type { UserProfile } from '../types/models';
import { cleanText } from '../utils/validation';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isActiveMember: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const ensureProfile = useCallback(async (user: FirebaseUser): Promise<UserProfile | null> => {
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return { ...(snap.data() as Omit<UserProfile, 'uid'>), uid: snap.id };
      }

      const isBootstrapAdmin =
        user.emailVerified === true &&
        (user.email ?? '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      const newProfile = {
        uid: user.uid,
        email: cleanText(user.email ?? '', 160),
        displayName: cleanText(user.displayName || user.email?.split('@')[0] || 'Pengguna Kantor', 120),
        role: isBootstrapAdmin ? 'admin' : 'pending',
        isActive: isBootstrapAdmin,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      return {
        uid: user.uid,
        email: newProfile.email,
        displayName: newProfile.displayName,
        role: newProfile.role as UserProfile['role'],
        isActive: newProfile.isActive,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      const loaded = await ensureProfile(auth.currentUser);
      setProfile(loaded);
    } catch (error) {
      setAuthError(parseFriendlyError(error));
    }
  }, [ensureProfile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const loaded = await ensureProfile(user);
        setProfile(loaded);
      } catch (error) {
        setAuthError(parseFriendlyError(error));
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [ensureProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(parseFriendlyError(error));
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
    setFirebaseUser(null);
  }, []);

  const isAdmin =
    !!firebaseUser &&
    firebaseUser.emailVerified &&
    ((firebaseUser.email ?? '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
      (profile?.role === 'admin' && profile?.isActive === true));

  const isActiveMember =
    isAdmin ||
    (!!firebaseUser &&
      firebaseUser.emailVerified &&
      profile?.isActive === true &&
      (profile.role === 'admin' || profile.role === 'staff'));

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        isAdmin,
        isActiveMember,
        authError,
        signInWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

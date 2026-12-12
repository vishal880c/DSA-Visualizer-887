import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  createSafeId,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeString,
} from '../firebase';
import type { DSAModuleId } from '../dsa/types';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'user' | 'admin';
  status: 'online' | 'offline';
  loginCount: number;
  logoutCount: number;
  inspectionCount: number;
  lastLoginAt?: Timestamp | null;
  lastLogoutAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  logInspection: (
    moduleId: Exclude<DSAModuleId, 'admin'>,
    action: string,
    details: string,
  ) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAdminGrant, setHasAdminGrant] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isBootstrappedAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );
  const isAdmin = Boolean(isBootstrappedAdmin || hasAdminGrant || profile?.role === 'admin');

  const fetchUserProfileAndAdmin = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        setProfile(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    const adminPath = `admins/${firebaseUser.uid}`;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      setHasAdminGrant(adminSnap.exists());
    } catch {
      // Non-admins may not have an admin grant doc; ignore non-existent check safely
      setHasAdminGrant(false);
    }
    void adminPath;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await fetchUserProfileAndAdmin(nextUser);
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setProfile(null);
        setHasAdminGrant(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [fetchUserProfileAndAdmin]);

  const loginWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedUser = cred.user;
      const uid = signedUser.uid;
      const email = sanitizeString(signedUser.email, 160, 'unknown@example.com');
      const displayName = sanitizeString(
        signedUser.displayName || email.split('@')[0],
        100,
        'Learner',
      );
      const photoURL = sanitizeString(signedUser.photoURL, 500, '');
      const userAgent = sanitizeString(navigator.userAgent, 240, 'Browser');

      const userRef = doc(db, 'users', uid);
      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }

      let adminGrantExists = false;
      try {
        const adminGrantSnap = await getDoc(doc(db, 'admins', uid));
        adminGrantExists = adminGrantSnap.exists();
      } catch {
        adminGrantExists = false;
      }

      const qualifiesAdmin =
        (signedUser.emailVerified &&
          email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) ||
        adminGrantExists;

      const batch = writeBatch(db);
      const eventId = createSafeId('evt_in');
      const eventRef = doc(db, 'authEvents', eventId);

      if (!existingSnap.exists()) {
        batch.set(userRef, {
          uid,
          displayName,
          email,
          photoURL,
          role: qualifiesAdmin ? 'admin' : 'user',
          status: 'online',
          loginCount: 1,
          logoutCount: 0,
          inspectionCount: 0,
          lastLoginAt: serverTimestamp(),
          lastLogoutAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(userRef, {
          displayName,
          email,
          photoURL,
          status: 'online',
          loginCount: increment(1),
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(eventRef, {
        uid,
        userEmail: email,
        displayName,
        eventType: 'login',
        provider: 'google.com',
        userAgent,
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid} + authEvents/${eventId}`);
      }

      await fetchUserProfileAndAdmin(signedUser);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before completion.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the Google sign-in popup. Please allow popups and try again.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, [fetchUserProfileAndAdmin]);

  const logout = useCallback(async () => {
    const current = auth.currentUser;
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (current) {
        const uid = current.uid;
        const email = sanitizeString(current.email, 160, 'unknown@example.com');
        const displayName = sanitizeString(
          current.displayName || email.split('@')[0],
          100,
          'Learner',
        );
        const userAgent = sanitizeString(navigator.userAgent, 240, 'Browser');

        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);
        const eventId = createSafeId('evt_out');
        const eventRef = doc(db, 'authEvents', eventId);

        batch.update(userRef, {
          status: 'offline',
          logoutCount: increment(1),
          lastLogoutAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(eventRef, {
          uid,
          userEmail: email,
          displayName,
          eventType: 'logout',
          provider: 'google.com',
          userAgent,
          createdAt: serverTimestamp(),
        });

        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid} + authEvents/${eventId}`);
        }
      }

      await signOut(auth);
      setProfile(null);
      setHasAdminGrant(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logInspection = useCallback(
    async (
      moduleId: Exclude<DSAModuleId, 'admin'>,
      action: string,
      details: string,
    ) => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) return;

      const uid = current.uid;
      const email = sanitizeString(current.email, 160, 'unknown@example.com');
      const displayName = sanitizeString(
        current.displayName || email.split('@')[0],
        100,
        'Learner',
      );

      const logId = createSafeId('insp');
      const batch = writeBatch(db);
      batch.set(doc(db, 'inspectionLogs', logId), {
        uid,
        userEmail: email,
        displayName,
        moduleId,
        action: sanitizeString(action, 80, 'Inspect'),
        details: sanitizeString(details, 300, 'Performed operation'),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        inspectionCount: increment(1),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        setProfile((prev) =>
          prev ? { ...prev, inspectionCount: prev.inspectionCount + 1 } : prev,
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `inspectionLogs/${logId}`);
      }
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        isAdmin,
        authBusy,
        authError,
        loginWithGoogle,
        logout,
        logInspection,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

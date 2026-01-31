import { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User, type Auth } from 'firebase/auth';
import { auth, signInWithGoogleAndSave, signOutUser, signInWithGoogleRedirect, processRedirectResult } from '../../lib/firebase';

export default function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth as Auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Process redirect result (if using redirect sign-in flow)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const redirectedUser = await processRedirectResult();
        if (mounted && redirectedUser) {
          setUser(redirectedUser as User);
        }
      } catch (e) {
        console.error('Error processing redirect result', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const user = await signInWithGoogleAndSave();
    // Đồng bộ email về WebUser trên backend
    if (user && user.uid && user.email) {
      try {
        await fetch('/api/update-user-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: user.uid, email: user.email })
        });
      } catch (e) {
        console.error('Lỗi đồng bộ email về WebUser:', e);
      }
    }
    return user;
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const signInWithGoogleRedirectClient = useCallback(async () => {
    return await signInWithGoogleRedirect();
  }, []);

  return { user, loading, signInWithGoogle, signInWithGoogleRedirect: signInWithGoogleRedirectClient, signOut };
}

import { useEffect, useState } from 'react';
import {
  fetchAuthSession,
  signInWithRedirect,
  signOut,
} from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { AuthContext } from './useAuth';

async function fetchUserFromSession() {
  try {
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;

    if (!idToken) {
      return null;
    }

    const payload = idToken.payload;
    return {
      sub: payload.sub,
      email: payload.email || 'No email',
      name: payload.name || payload.email || 'CloudSnap User',
      groups: payload['cognito:groups'] || [],
    };
  } catch (err) {
    console.error('Failed to load auth session:', err);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const isOAuthCallback = new URLSearchParams(window.location.search).has(
      'code'
    );

    const unsubscribe = Hub.listen('auth', ({ payload }) => {
      switch (payload.event) {
        case 'signedIn':
        case 'signInWithRedirect':
          setAuthError('');
          fetchUserFromSession().then((currentUser) => {
            if (isMounted) {
              setUser(currentUser);
              setLoading(false);
            }
          });
          break;
        case 'signedOut':
          setUser(null);
          setLoading(false);
          break;
        case 'signInWithRedirect_failure':
          console.error('OAuth sign-in failed:', payload.data);
          setAuthError('Google sign-in failed. Check the browser console.');
          setLoading(false);
          break;
        default:
          break;
      }
    });

    fetchUserFromSession().then((currentUser) => {
      if (!isMounted) return;
      if (currentUser) {
        setUser(currentUser);
        setLoading(false);
      } else if (!isOAuthCallback) {
        setUser(null);
        setLoading(false);
      }
    });

    const fallbackTimer = isOAuthCallback
      ? setTimeout(() => {
          fetchUserFromSession().then((currentUser) => {
            if (isMounted) {
              setUser(currentUser);
              setLoading(false);
            }
          });
        }, 4000)
      : null;

    return () => {
      isMounted = false;
      unsubscribe();
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, []);

  const loginWithGoogle = async () => {
    setAuthError('');
    try {
      await signInWithRedirect({ provider: 'Google' });
    } catch (err) {
      console.error('Redirect error:', err);
      setAuthError(err.message || 'Unable to start Google sign-in.');
    }
  };

  const logout = async () => {
    try {
      await signOut();
      setUser(null);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, authError, loginWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
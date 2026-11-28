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
    const rawGroups = payload['cognito:groups'] || [];
    const appGroups = rawGroups.filter((g) => g === 'Admins' || g === 'Users');
    const isAdmin = appGroups.includes('Admins');

    return {
      sub: payload.sub,
      email: payload.email || 'No email',
      name: payload.name || payload.email || 'CloudSnap User',
      groups: appGroups,
      isAdmin,
      role: isAdmin ? 'Admin' : 'User',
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
    const params = new URLSearchParams(window.location.search);
    const oauthError =
      params.get('error_description') || params.get('error');
    const isOAuthCallback = params.has('code');

    const resolveInitialSession = async () => {
      await Promise.resolve();
      if (!isMounted) return;

      if (oauthError) {
        console.error('Cognito OAuth callback error:', oauthError);
        setAuthError(`Cognito Error: ${oauthError}`);
        setUser(null);
        setLoading(false);
        return;
      }

      const currentUser = await fetchUserFromSession();
      if (!isMounted) return;

      if (currentUser) {
        setUser(currentUser);
        setLoading(false);
      } else if (!isOAuthCallback) {
        setUser(null);
        setLoading(false);
      }
    };

    resolveInitialSession();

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

    let attempts = 0;
    const pollTimer = isOAuthCallback
      ? setInterval(async () => {
          attempts += 1;
          const currentUser = await fetchUserFromSession();
          if (!isMounted) return;

          if (currentUser) {
            clearInterval(pollTimer);
            setUser(currentUser);
            setLoading(false);
          } else if (attempts >= 8) {
            clearInterval(pollTimer);
            console.warn(
              'OAuth callback timed out without a session. Verify .env URLs and Cognito App Client settings.'
            );
            setAuthError(
              'Google login returned, but Cognito did not issue a session. Check .env URLs.'
            );
            setUser(null);
            setLoading(false);
          }
        }, 600)
      : null;

    return () => {
      isMounted = false;
      unsubscribe();
      if (pollTimer) clearInterval(pollTimer);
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
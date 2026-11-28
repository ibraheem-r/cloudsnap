import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { user, loading, authError, loginWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="center-screen">
        <p className="muted">Loading CloudSnap...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="center-screen">
      <div className="card login-card">
        <h1>CloudSnap</h1>
        <p className="subtitle">Serverless Photo Gallery on AWS</p>
        <p className="muted" style={{ marginTop: '12px' }}>
          Sign in with your Google account via Amazon Cognito to access your
          protected gallery, APIs, and S3 storage.
        </p>

        {authError && <p className="error-text">{authError}</p>}

        <button className="btn btn-primary full-width" onClick={loginWithGoogle}>
          Sign in with Google
        </button>
      </div>
    </div>
  );
}
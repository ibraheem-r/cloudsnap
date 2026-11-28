import { useState } from 'react';
import { useAuth } from '../context/useAuth';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [photos] = useState([]);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>CloudSnap</h1>
          <p className="subtitle">Serverless Photo Gallery on AWS</p>
        </div>

        <div className="auth-controls">
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-email">{user.email}</span>
          </div>
          <button className="btn btn-danger" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="main">
        <section className="card">
          <h2>1. Account & REST API Status</h2>
          <p className="muted">
            Authenticated via Amazon Cognito + Google OAuth.
          </p>
          <div className="badge-row">
            <strong>Cognito Groups:</strong>{' '}
            {user.groups.length > 0 ? (
              user.groups.map((group) => (
                <span key={group} className="badge">
                  {group}
                </span>
              ))
            ) : (
              <span className="badge badge-muted">
                None yet (Phase 3 Post Confirmation Lambda)
              </span>
            )}
          </div>
        </section>

        <section className="card">
          <h2>2. Upload Photo (S3 + AppSync GraphQL)</h2>
          <p className="muted">
            In Phases 5–6, you will upload images to Amazon S3 and save photo
            titles/metadata via AWS AppSync GraphQL.
          </p>
          <button className="btn" disabled>
            Upload Image (Phase 6)
          </button>
        </section>

        <section className="card">
          <h2>3. Photo Gallery</h2>
          {photos.length === 0 ? (
            <p className="muted">
              No photos yet. Connect S3 & AppSync to see your gallery here.
            </p>
          ) : (
            <div className="gallery-grid">
              {photos.map((photo) => (
                <div key={photo.id} className="photo-card">
                  <img src={photo.url} alt={photo.title} />
                  <p>{photo.title}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
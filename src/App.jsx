import { useState } from 'react';

export default function App() {
  // Placeholder state — we will wire real AWS services into these in Phases 2–6
  const [user] = useState(null);
  const [photos] = useState([]);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>CloudSnap</h1>
          <p className="subtitle">Serverless Photo Gallery on AWS</p>
        </div>

        <div className="auth-controls">
          {user ? (
            <span>Signed in as {user.email}</span>
          ) : (
            <button className="btn btn-primary" disabled>
              Sign in with Google (Phase 2)
            </button>
          )}
        </div>
      </header>

      <main className="main">
        <section className="card">
          <h2>1. Account & REST API Status</h2>
          <p className="muted">
            In Phases 2–4, this panel will display your Cognito group (Users / Admins)
            and fetch protected data from API Gateway + Lambda.
          </p>
        </section>

        <section className="card">
          <h2>2. Upload Photo (S3 + AppSync GraphQL)</h2>
          <p className="muted">
            In Phases 5–6, signed-in users will upload images to Amazon S3 and save
            photo titles/metadata via AWS AppSync GraphQL.
          </p>
          <button className="btn" disabled>
            Upload Image (Phase 6)
          </button>
        </section>

        <section className="card">
          <h2>3. Photo Gallery</h2>
          {photos.length === 0 ? (
            <p className="muted">No photos yet. Connect S3 & AppSync to see your gallery here.</p>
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
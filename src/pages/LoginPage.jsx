import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { user, loading, authError, loginWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="center-screen">
        <div className="loading-pill">Loading CloudSnap...</div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand-mark">
            <span className="brand-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M7 18h10a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 7.2 8.5 4.5 4.5 0 0 0 7 18Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="2.2" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-name">CloudSnap</span>
          </div>

          <button
            type="button"
            className="nav-signin-btn"
            onClick={loginWithGoogle}
          >
            Sign in
          </button>
        </div>
      </header>

      {/* Split Hero Section */}
      <main className="landing-hero">
        <div className="hero-copy">
          <span className="hero-badge">Serverless AWS Photo Gallery</span>
          <h1 className="hero-title">
            Your private photo library, organized automatically by AI.
          </h1>
          <p className="hero-subtitle">
            Upload photos straight to Amazon S3, get instant AI-detected tags,
            and browse everything in a fast masonry gallery with full-screen
            lightbox previews.
          </p>

          {authError && (
            <div className="gallery-error" role="alert">
              {authError}
            </div>
          )}

          <div className="hero-cta-row">
            <button
              type="button"
              className="google-btn"
              onClick={loginWithGoogle}
            >
              <svg
                className="google-icon"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="hero-stack">
            <span>Amazon Cognito</span>
            <span>·</span>
            <span>S3 Pre-Signed URLs</span>
            <span>·</span>
            <span>AI Label Tagging</span>
            <span>·</span>
            <span>DynamoDB</span>
          </div>
        </div>

        {/* Clean Light Gallery Preview Mockup */}
        <div className="hero-preview" aria-hidden="true">
          <div className="preview-window">
            <div className="preview-topbar">
              <div className="preview-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-search">Search titles or #tags...</div>
            </div>

            <div className="preview-body">
              <div className="preview-sidebar">
                <div className="preview-nav-item active">All Photos</div>
                <div className="preview-nav-item">My Photos</div>
                <div className="preview-tag-label">AI TAGS</div>
                <div className="preview-tag">#nature</div>
                <div className="preview-tag">#cityscape</div>
                <div className="preview-tag">#portrait</div>
                <div className="preview-tag">#sunset</div>
              </div>

              <div className="preview-masonry">
                <div className="preview-col">
                  <div className="preview-card tall tint-blue">
                    <span className="preview-chip">#mountains</span>
                  </div>
                  <div className="preview-card short tint-amber">
                    <span className="preview-chip">#sunset</span>
                  </div>
                </div>
                <div className="preview-col">
                  <div className="preview-card short tint-emerald">
                    <span className="preview-chip">#nature</span>
                  </div>
                  <div className="preview-card tall tint-slate">
                    <span className="preview-chip">#architecture</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Highlights */}
      <section className="landing-features" aria-label="Key features">
        <div className="feature-card">
          <div className="feature-icon">01</div>
          <h3>Private S3 Storage</h3>
          <p>
            Every image is stored securely in Amazon S3 and served through
            short-lived pre-signed URLs tied to your Cognito session.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">02</div>
          <h3>Automatic AI Tagging</h3>
          <p>
            Uploaded photos are analyzed automatically so you can filter your
            entire library by detected subjects and keywords.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">03</div>
          <h3>Masonry &amp; Lightbox</h3>
          <p>
            Preserve portrait and landscape ratios in a responsive masonry grid
            with a full-screen lightbox and keyboard navigation.
          </p>
        </div>
      </section>
    </div>
  );
}
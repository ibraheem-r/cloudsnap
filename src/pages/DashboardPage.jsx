import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import PhotoUploadForm from '../components/PhotoUploadForm';
import PhotoGallery from '../components/PhotoGallery';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [showUploader, setShowUploader] = useState(false);

  const handlePhotoUploaded = () => {
    setRefreshKey((prev) => prev + 1);
    setShowUploader(false);
  };

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentUserId = user?.sub || user?.userId || user?.id;

  return (
    <div className="dashboard-page">
      <header className="dashboard-navbar">
        <div className="dashboard-navbar-inner">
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

          <div className="navbar-actions">
            <button
              type="button"
              className={`upload-toggle-btn ${showUploader ? 'active' : ''}`}
              onClick={() => setShowUploader((prev) => !prev)}
            >
              {showUploader ? 'Close Upload' : '+ Upload Photo'}
            </button>

            <div className="user-pill" title={user?.email || ''}>
              <span className="user-avatar" aria-hidden="true">
                {initials}
              </span>
              <div className="user-meta">
                <span className="user-name">{user?.name || 'Signed in'}</span>
                <span className="user-role">
                  {user?.role || 'User'}
                  {user?.groups?.length ? ` · ${user.groups.join(', ')}` : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="signout-btn"
              onClick={logout}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {showUploader && (
        <section className="upload-drawer" aria-label="Upload a new photo">
          <div className="upload-drawer-inner">
            <PhotoUploadForm onPhotoUploaded={handlePhotoUploaded} />
          </div>
        </section>
      )}

      <PhotoGallery
        currentUserId={currentUserId}
        refreshTrigger={refreshKey}
      />
    </div>
  );
}
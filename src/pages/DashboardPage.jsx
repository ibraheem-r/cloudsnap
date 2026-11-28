import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import PhotoUploadForm from '../components/PhotoUploadForm';
import PhotoGallery from '../components/PhotoGallery';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  const handlePhotoUploaded = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <main className="page-container">
      <header className="dashboard-header card">
        <div>
          <h1>CloudSnap Dashboard</h1>
          <p className="muted">
            Signed in as <strong>{user?.name}</strong> ({user?.email})
          </p>
          <p className="muted">
            Role: <strong>{user?.role || 'User'}</strong> · Groups:{' '}
            <strong>
              {user?.groups?.length ? user.groups.join(', ') : 'None'}
            </strong>
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={logout}
        >
          Sign Out
        </button>
      </header>

      <PhotoUploadForm onPhotoUploaded={handlePhotoUploaded} />

      <PhotoGallery currentUser={user} refreshTrigger={refreshKey} />
    </main>
  );
}
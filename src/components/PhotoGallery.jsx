import { useEffect, useState } from 'react';
import {
  fetchPhotos,
  getPhotoUrl,
  deletePhotoMetadata,
  deletePhotoFromS3,
} from '../services/photoService';

export default function PhotoGallery({ currentUser, refreshTrigger }) {
  const [photos, setPhotos] = useState([]);
  const [urls, setUrls] = useState({});
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function runLoad() {
      try {
        const items = await fetchPhotos({ mineOnly });
        if (!active) return;

        setPhotos(items);

        const urlEntries = await Promise.all(
          items.map(async (item) => {
            try {
              const signedUrl = await getPhotoUrl(item.s3Key);
              return [item.photoId, signedUrl];
            } catch (err) {
              console.error(`Failed to load URL for ${item.photoId}:`, err);
              return [item.photoId, ''];
            }
          })
        );

        if (!active) return;
        setUrls(Object.fromEntries(urlEntries));
        setError('');
      } catch (err) {
        if (!active) return;
        console.error('Failed to load photos:', err);
        setError(err.message || 'Unable to load photos.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    runLoad();

    return () => {
      active = false;
    };
  }, [mineOnly, refreshTrigger]);

  const handleToggleFilter = (nextMineOnly) => {
    setLoading(true);
    setError('');
    setMineOnly(nextMineOnly);
  };

  const handleDelete = async (photo) => {
    setDeletingId(photo.photoId);
    setError('');
    try {
      await deletePhotoMetadata(photo.photoId);
      if (photo.s3Key) {
        await deletePhotoFromS3(photo.s3Key).catch((err) =>
          console.warn('S3 object cleanup warning:', err)
        );
      }
      setPhotos((prev) => prev.filter((p) => p.photoId !== photo.photoId));
    } catch (err) {
      console.error('Delete failed:', err);
      setError(err.message || 'Failed to delete photo.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="card">
      <div className="gallery-header">
        <h2>{mineOnly ? 'My Photos' : 'Photo Gallery'}</h2>
        <div className="filter-buttons">
          <button
            type="button"
            className={`btn ${!mineOnly ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleToggleFilter(false)}
          >
            All Photos
          </button>
          <button
            type="button"
            className={`btn ${mineOnly ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleToggleFilter(true)}
          >
            My Photos
          </button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      {loading ? (
        <p className="muted">Loading photos...</p>
      ) : photos.length === 0 ? (
        <p className="muted">No photos yet. Upload your first photo above.</p>
      ) : (
        <div className="photo-grid">
          {photos.map((photo) => {
            const canDelete =
              photo.userId === currentUser?.sub || currentUser?.isAdmin;

            return (
              <article key={photo.photoId} className="photo-card">
                {urls[photo.photoId] ? (
                  <img
                    src={urls[photo.photoId]}
                    alt={photo.title}
                    className="photo-img"
                  />
                ) : (
                  <div className="photo-placeholder">Image unavailable</div>
                )}

                <div className="photo-body">
                  <h3>{photo.title}</h3>
                  {photo.description && <p>{photo.description}</p>}
                  <p className="muted">
                    By {photo.userName || photo.userEmail}
                  </p>

                  {canDelete && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={deletingId === photo.photoId}
                      onClick={() => handleDelete(photo)}
                    >
                      {deletingId === photo.photoId ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
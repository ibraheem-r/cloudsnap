import { useState, useEffect, useMemo } from 'react';
import { getUrl } from 'aws-amplify/storage';
import { fetchPhotos, deletePhoto } from '../services/photoService';

export default function PhotoGallery({ currentUserId, refreshTrigger = 0 }) {
  const [photos, setPhotos] = useState([]);
  const [imageUrls, setImageUrls] = useState({});
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'mine'
  const [manualRefresh, setManualRefresh] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [lightboxPhotoId, setLightboxPhotoId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const data = await fetchPhotos({ mine: filterMode === 'mine' });
        if (isCancelled) return;

        const items = Array.isArray(data) ? data : data?.items || [];
        items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        const urlEntries = await Promise.all(
          items.map(async (photo) => {
            if (!photo.s3Key) return [photo.photoId, null];
            try {
              const { url } = await getUrl({
                path: photo.s3Key,
                options: { expiresIn: 900 },
              });
              return [photo.photoId, url.toString()];
            } catch (urlErr) {
              console.error(`Failed to sign URL for ${photo.s3Key}:`, urlErr);
              return [photo.photoId, null];
            }
          })
        );

        if (isCancelled) return;
        setPhotos(items);
        setImageUrls(Object.fromEntries(urlEntries));
        setError('');
      } catch (err) {
        if (isCancelled) return;
        console.error('Error loading photos:', err);
        setError(err.message || 'Failed to load photos. Please try again.');
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      isCancelled = true;
    };
  }, [filterMode, refreshTrigger, manualRefresh]);

  const tagCounts = useMemo(() => {
    const counts = new Map();
    photos.forEach((photo) => {
      if (Array.isArray(photo.tags)) {
        photo.tags.forEach((tag) => {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        });
      }
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return photos.filter((photo) => {
      const tags = Array.isArray(photo.tags) ? photo.tags : [];
      if (selectedTag && !tags.includes(selectedTag)) return false;
      if (!query) return true;

      const inTitle = (photo.title || '').toLowerCase().includes(query);
      const inDescription = (photo.description || '').toLowerCase().includes(query);
      const inTags = tags.some((tag) => tag.toLowerCase().includes(query));
      return inTitle || inDescription || inTags;
    });
  }, [photos, searchQuery, selectedTag]);

  const lightboxIndex = useMemo(
    () => filteredPhotos.findIndex((p) => p.photoId === lightboxPhotoId),
    [filteredPhotos, lightboxPhotoId]
  );
  const activePhoto = lightboxIndex >= 0 ? filteredPhotos[lightboxIndex] : null;

  useEffect(() => {
    if (!activePhoto) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxPhotoId(null);
      } else if (e.key === 'ArrowRight' && filteredPhotos.length > 1) {
        const nextIdx = (lightboxIndex + 1) % filteredPhotos.length;
        setLightboxPhotoId(filteredPhotos[nextIdx].photoId);
      } else if (e.key === 'ArrowLeft' && filteredPhotos.length > 1) {
        const prevIdx = (lightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length;
        setLightboxPhotoId(filteredPhotos[prevIdx].photoId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePhoto, filteredPhotos, lightboxIndex]);

  const handleFilterChange = (mode) => {
    if (mode === filterMode) return;
    setLoading(true);
    setError('');
    setSelectedTag('');
    setFilterMode(mode);
  };

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    setManualRefresh((prev) => prev + 1);
  };

  const handleTagClick = (tag) => {
    setSelectedTag((prev) => (prev === tag ? '' : tag));
  };

  const handleDelete = async (photo) => {
    const confirmed = window.confirm(
      `Delete "${photo.title || 'this photo'}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(photo.photoId);
    setError('');

    try {
      await deletePhoto(photo.photoId, photo.s3Key);
      setPhotos((prev) => prev.filter((item) => item.photoId !== photo.photoId));
      setImageUrls((prev) => {
        const updated = { ...prev };
        delete updated[photo.photoId];
        return updated;
      });
      if (lightboxPhotoId === photo.photoId) {
        setLightboxPhotoId(null);
      }
    } catch (err) {
      console.error('Error deleting photo:', err);
      setError(err.message || 'Failed to delete photo.');
    } finally {
      setDeletingId(null);
    }
  };

  const stepLightbox = (direction) => {
    if (filteredPhotos.length <= 1) return;
    const nextIdx = (lightboxIndex + direction + filteredPhotos.length) % filteredPhotos.length;
    setLightboxPhotoId(filteredPhotos[nextIdx].photoId);
  };

  return (
    <div className="gallery-shell">
      <aside className="gallery-sidebar" aria-label="Gallery navigation">
        <div className="sidebar-group">
          <span className="sidebar-label">Library</span>
          <button
            type="button"
            className={`sidebar-nav-btn ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => handleFilterChange('all')}
          >
            <span>All Photos</span>
            {filterMode === 'all' && <span className="sidebar-count">{photos.length}</span>}
          </button>
          <button
            type="button"
            className={`sidebar-nav-btn ${filterMode === 'mine' ? 'active' : ''}`}
            onClick={() => handleFilterChange('mine')}
          >
            <span>My Photos</span>
            {filterMode === 'mine' && <span className="sidebar-count">{photos.length}</span>}
          </button>
        </div>

        <div className="sidebar-group">
          <div className="sidebar-label-row">
            <span className="sidebar-label">AI Tags</span>
            {selectedTag && (
              <button
                type="button"
                className="sidebar-clear-btn"
                onClick={() => setSelectedTag('')}
              >
                Clear
              </button>
            )}
          </div>

          {tagCounts.length === 0 ? (
            <p className="sidebar-empty">Tags appear automatically after upload.</p>
          ) : (
            <div className="sidebar-tag-list">
              {tagCounts.map(([tag, count]) => (
                <button
                  key={tag}
                  type="button"
                  className={`sidebar-tag-btn ${selectedTag === tag ? 'active' : ''}`}
                  onClick={() => handleTagClick(tag)}
                >
                  <span>#{tag}</span>
                  <span className="sidebar-count">{count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      <main className="gallery-main">
        <div className="gallery-topbar">
          <div className="gallery-heading-group">
            <h2 className="gallery-heading">
              {filterMode === 'mine' ? 'My Photos' : 'All Photos'}
              {selectedTag && <span className="active-tag-badge">#{selectedTag}</span>}
            </h2>
            <span className="gallery-subtitle">
              {filteredPhotos.length} {filteredPhotos.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>

          <div className="gallery-search-group">
            <input
              type="search"
              className="gallery-search-input"
              placeholder="Search titles, descriptions, or AI tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search photos"
            />
            <button
              type="button"
              className="refresh-btn"
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh gallery and AI tags"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && (
          <div className="gallery-error" role="alert">
            {error}
          </div>
        )}

        {loading && photos.length === 0 ? (
          <div className="gallery-status">Loading your gallery...</div>
        ) : filteredPhotos.length === 0 ? (
          <div className="gallery-status">
            {photos.length === 0
              ? 'No photos uploaded yet. Upload your first photo above!'
              : 'No photos match your current search or AI tag filter.'}
          </div>
        ) : (
          <div className="masonry-grid">
            {filteredPhotos.map((photo) => {
              const tags = Array.isArray(photo.tags) ? photo.tags : [];
              const imgSrc = imageUrls[photo.photoId];

              return (
                <article key={photo.photoId} className="masonry-card">
                  <button
                    type="button"
                    className="masonry-image-btn"
                    onClick={() => setLightboxPhotoId(photo.photoId)}
                    aria-label={`Open ${photo.title || 'photo'} in full screen`}
                  >
                    {imgSrc ? (
                      <img src={imgSrc} alt={photo.title || 'Uploaded photo'} loading="lazy" />
                    ) : (
                      <div className="photo-placeholder">Image unavailable</div>
                    )}
                    <div className="masonry-overlay">
                      <span className="overlay-title">{photo.title || 'Untitled'}</span>
                      <span className="overlay-hint">View full screen</span>
                    </div>
                  </button>

                  <div className="masonry-card-footer">
                    <div className="photo-tags">
                      {tags.length > 0 ? (
                        tags.slice(0, 4).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className={`tag-chip ${selectedTag === tag ? 'active' : ''}`}
                            onClick={() => handleTagClick(tag)}
                          >
                            #{tag}
                          </button>
                        ))
                      ) : (
                        <span className="tagging-pending">AI tagging pending...</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {activePhoto && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title || 'Photo preview'}
          onClick={() => setLightboxPhotoId(null)}
        >
          <div className="lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setLightboxPhotoId(null)}
              aria-label="Close lightbox"
            >
              ×
            </button>

            <div className="lightbox-stage">
              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav prev"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous photo"
                >
                  ‹
                </button>
              )}

              {imageUrls[activePhoto.photoId] ? (
                <img
                  src={imageUrls[activePhoto.photoId]}
                  alt={activePhoto.title || 'Full-size photo'}
                  className="lightbox-img"
                />
              ) : (
                <div className="photo-placeholder">Image unavailable</div>
              )}

              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav next"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next photo"
                >
                  ›
                </button>
              )}
            </div>

            <aside className="lightbox-meta">
              <div className="lightbox-meta-header">
                <h3>{activePhoto.title || 'Untitled'}</h3>
                {activePhoto.createdAt && (
                  <time className="photo-date" dateTime={activePhoto.createdAt}>
                    {new Date(activePhoto.createdAt).toLocaleString()}
                  </time>
                )}
              </div>

              {activePhoto.description && (
                <p className="lightbox-description">{activePhoto.description}</p>
              )}

              <div className="lightbox-tags-section">
                <span className="sidebar-label">AI Detected Labels</span>
                <div className="photo-tags">
                  {Array.isArray(activePhoto.tags) && activePhoto.tags.length > 0 ? (
                    activePhoto.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`tag-chip ${selectedTag === tag ? 'active' : ''}`}
                        onClick={() => {
                          handleTagClick(tag);
                          setLightboxPhotoId(null);
                        }}
                      >
                        #{tag}
                      </button>
                    ))
                  ) : (
                    <span className="tagging-pending">AI tagging pending...</span>
                  )}
                </div>
              </div>

              <div className="lightbox-actions">
                {imageUrls[activePhoto.photoId] && (
                  <a
                    href={imageUrls[activePhoto.photoId]}
                    target="_blank"
                    rel="noreferrer"
                    className="lightbox-action-btn secondary"
                  >
                    Open Original
                  </a>
                )}

                {Boolean(currentUserId && activePhoto.userId === currentUserId) && (
                  <button
                    type="button"
                    className="lightbox-action-btn danger"
                    onClick={() => handleDelete(activePhoto)}
                    disabled={deletingId === activePhoto.photoId}
                  >
                    {deletingId === activePhoto.photoId ? 'Deleting...' : 'Delete Photo'}
                  </button>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
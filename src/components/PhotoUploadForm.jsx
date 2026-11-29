import { useState, useEffect, useRef } from 'react';
import { uploadPhotoToS3, createPhotoMetadata } from '../services/photoService';

function createItemId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function PhotoUploadForm({ onPhotoUploaded }) {
  const [items, setItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef(new Set());

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const revokeUrl = (url) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    previewUrlsRef.current.delete(url);
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    setGlobalError('');
    const validItems = [];
    let skippedCount = 0;

    incoming.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        skippedCount += 1;
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);

      validItems.push({
        id: createItemId(),
        file,
        previewUrl,
        title: file.name.replace(/\.[^/.]+$/, ''),
        description: '',
        progress: 0,
        status: 'pending', // 'pending' | 'uploading' | 'done' | 'error'
        error: '',
      });
    });

    if (skippedCount > 0) {
      setGlobalError(
        `Skipped ${skippedCount} non-image ${skippedCount === 1 ? 'file' : 'files'}. Only PNG, JPG, WEBP, and GIF are supported.`
      );
    }

    if (validItems.length > 0) {
      setItems((prev) => [...prev, ...validItems]);
    }
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!submitting) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (submitting) return;
    addFiles(e.dataTransfer.files);
  };

  const updateItem = (id, patch) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeUrl(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((item) => revokeUrl(item.previewUrl));
    setItems([]);
    setGlobalError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (items.length === 0) {
      setGlobalError('Choose at least one photo before uploading.');
      return;
    }

    const missingTitle = items.find((item) => !item.title.trim());
    if (missingTitle) {
      setGlobalError('Every photo needs a title before uploading.');
      return;
    }

    setSubmitting(true);
    setGlobalError('');

    const createdPhotos = [];
    const succeededIds = new Set();
    let failedCount = 0;

    for (const item of items) {
      if (item.status === 'done') {
        succeededIds.add(item.id);
        continue;
      }

      updateItem(item.id, { status: 'uploading', progress: 5, error: '' });

      try {
        const s3Key = await uploadPhotoToS3(item.file, (pct) => {
          updateItem(item.id, { progress: pct });
        });

        const created = await createPhotoMetadata({
          title: item.title.trim(),
          description: item.description.trim(),
          s3Key,
        });

        createdPhotos.push(created);
        succeededIds.add(item.id);
        updateItem(item.id, { status: 'done', progress: 100 });
      } catch (err) {
        console.error(`Upload error for ${item.file.name}:`, err);
        failedCount += 1;
        updateItem(item.id, {
          status: 'error',
          progress: 0,
          error: err.message || 'Failed to upload photo.',
        });
      }
    }

    setSubmitting(false);

    if (failedCount === 0) {
      items.forEach((item) => revokeUrl(item.previewUrl));
      setItems([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onPhotoUploaded) {
        onPhotoUploaded(createdPhotos);
      }
    } else {
      // Remove completed photos and keep failed ones so the user can retry
      setItems((prev) => {
        prev.forEach((item) => {
          if (succeededIds.has(item.id)) revokeUrl(item.previewUrl);
        });
        return prev.filter((item) => !succeededIds.has(item.id));
      });

      setGlobalError(
        `${createdPhotos.length} uploaded, ${failedCount} failed. Fix or retry the remaining ${failedCount === 1 ? 'photo' : 'photos'}.`
      );
    }
  };

  const pendingCount = items.length;
  const uploadLabel = submitting
    ? 'Uploading...'
    : pendingCount <= 1
      ? 'Upload Photo'
      : `Upload ${pendingCount} Photos`;

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <div className="upload-form-header">
        <div>
          <h3>Upload Photos</h3>
          <p>
            Select or drop one or more images. Each photo uploads directly to
            private S3 and is auto-tagged with AI.
          </p>
        </div>
      </div>

      {/* Multi-file Dropzone */}
      <div
        className={`upload-dropzone multi ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !submitting && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !submitting) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Choose or drop image files"
      >
        <input
          ref={fileInputRef}
          id="photo-file"
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          disabled={submitting}
          className="sr-only-input"
        />

        <div className="upload-dropzone-empty">
          <span className="upload-dropzone-icon" aria-hidden="true">↑</span>
          <span className="upload-dropzone-title">
            {items.length > 0
              ? 'Click or drop to add more photos'
              : 'Click to select or drag & drop photos'}
          </span>
          <span className="upload-dropzone-hint">
            PNG, JPG, WEBP, or GIF · Multiple files supported
          </span>
        </div>
      </div>

      {/* Queued Photos List */}
      {items.length > 0 && (
        <div className="upload-queue">
          {items.map((item) => (
            <div
              key={item.id}
              className={`upload-queue-item status-${item.status}`}
            >
              <img
                src={item.previewUrl}
                alt={item.title || 'Preview'}
                className="upload-queue-thumb"
              />

              <div className="upload-queue-inputs">
                <div className="upload-queue-row">
                  <input
                    type="text"
                    placeholder="Photo title"
                    value={item.title}
                    onChange={(e) =>
                      updateItem(item.id, { title: e.target.value })
                    }
                    disabled={submitting || item.status === 'done'}
                    aria-label={`Title for ${item.file.name}`}
                  />
                  <input
                    type="text"
                    placeholder="Description (optional)"
                    value={item.description}
                    onChange={(e) =>
                      updateItem(item.id, { description: e.target.value })
                    }
                    disabled={submitting || item.status === 'done'}
                    aria-label={`Description for ${item.file.name}`}
                  />
                </div>

                {item.status === 'uploading' && (
                  <div className="upload-progress">
                    <div className="upload-progress-meta">
                      <span>Uploading to S3...</span>
                      <span>{item.progress}%</span>
                    </div>
                    <div className="upload-progress-track">
                      <div
                        className="upload-progress-fill"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {item.status === 'done' && (
                  <span className="upload-status-badge done">Uploaded</span>
                )}

                {item.status === 'error' && (
                  <span className="upload-status-badge error">
                    {item.error}
                  </span>
                )}
              </div>

              {!submitting && (
                <button
                  type="button"
                  className="upload-queue-remove"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  title="Remove"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {globalError && (
        <div className="gallery-error" role="alert">
          {globalError}
        </div>
      )}

      <div className="upload-footer">
        <span className="upload-count">
          {items.length === 0
            ? 'No photos selected'
            : `${items.length} ${items.length === 1 ? 'photo' : 'photos'} ready`}
        </span>

        <div className="upload-footer-actions">
          {items.length > 0 && !submitting && (
            <button
              type="button"
              className="btn"
              onClick={clearAll}
            >
              Clear All
            </button>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || items.length === 0}
          >
            {uploadLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
import { useState, useEffect, useRef } from 'react';
import { uploadPhotoToS3, createPhotoMetadata } from '../services/photoService';

export default function PhotoUploadForm({ onPhotoUploaded }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const applySelectedFile = (selected) => {
    setError('');
    if (!selected) {
      setFile(null);
      setPreviewUrl('');
      return;
    }
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    if (!title) {
      setTitle(selected.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleFileChange = (e) => {
    applySelectedFile(e.target.files?.[0] || null);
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
    applySelectedFile(e.dataTransfer.files?.[0] || null);
  };

  const handleClearFile = () => {
    setFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (!file) {
      setError('Choose a photo before uploading.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a photo title.');
      return;
    }

    setSubmitting(true);
    setError('');
    setProgress(5);

    try {
      const s3Key = await uploadPhotoToS3(file, (pct) => setProgress(pct));
      const created = await createPhotoMetadata({
        title: title.trim(),
        description: description.trim(),
        s3Key,
      });

      setFile(null);
      setPreviewUrl('');
      setTitle('');
      setDescription('');
      setProgress(0);
      form.reset();

      if (onPhotoUploaded) {
        onPhotoUploaded(created);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload photo.');
      setProgress(0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <div className="upload-form-header">
        <div>
          <h3>Upload a Photo</h3>
          <p>Images are uploaded directly to private S3 and auto-tagged with AI.</p>
        </div>
      </div>

      <div className="upload-form-grid">
        {/* Dropzone & Preview */}
        <div
          className={`upload-dropzone ${isDragging ? 'dragging' : ''} ${previewUrl ? 'has-preview' : ''}`}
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
          aria-label="Choose or drop an image file"
        >
          <input
            ref={fileInputRef}
            id="photo-file"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={submitting}
            className="sr-only-input"
          />

          {previewUrl ? (
            <div className="upload-preview-wrap">
              <img src={previewUrl} alt="Selected preview" className="upload-preview-img" />
              {!submitting && (
                <button
                  type="button"
                  className="upload-preview-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearFile();
                  }}
                >
                  Change photo
                </button>
              )}
            </div>
          ) : (
            <div className="upload-dropzone-empty">
              <span className="upload-dropzone-icon" aria-hidden="true">↑</span>
              <span className="upload-dropzone-title">
                Click to select or drag &amp; drop
              </span>
              <span className="upload-dropzone-hint">
                PNG, JPG, WEBP, or GIF
              </span>
            </div>
          )}
        </div>

        {/* Metadata Inputs */}
        <div className="upload-fields">
          <div className="upload-field">
            <label htmlFor="photo-title">Title</label>
            <input
              id="photo-title"
              type="text"
              placeholder="Sunset over Sydney Harbour"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="upload-field">
            <label htmlFor="photo-desc">Description (optional)</label>
            <textarea
              id="photo-desc"
              rows={3}
              placeholder="Shot on evening walk..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
            />
          </div>

          {progress > 0 && (
            <div className="upload-progress">
              <div className="upload-progress-meta">
                <span>Uploading to S3...</span>
                <span>{progress}%</span>
              </div>
              <div className="upload-progress-track">
                <div
                  className="upload-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="gallery-error" role="alert">
              {error}
            </div>
          )}

          <div className="upload-submit-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !file}
            >
              {submitting ? 'Uploading...' : 'Upload Photo'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
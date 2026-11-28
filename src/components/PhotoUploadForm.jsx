import { useState } from 'react';
import { uploadPhotoToS3, createPhotoMetadata } from '../services/photoService';

export default function PhotoUploadForm({ onPhotoUploaded }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.[^/.]+$/, ''));
    }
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
        title,
        description,
        s3Key,
      });

      setFile(null);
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
    <form className="card" onSubmit={handleSubmit}>
      <h2>Upload a Photo</h2>

      <div className="field">
        <label htmlFor="photo-file">Image File</label>
        <input
          id="photo-file"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={submitting}
        />
      </div>

      <div className="field">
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

      <div className="field">
        <label htmlFor="photo-desc">Description (optional)</label>
        <input
          id="photo-desc"
          type="text"
          placeholder="Shot on evening walk"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
        />
      </div>

      {progress > 0 && (
        <p className="muted">Uploading to S3: {progress}%</p>
      )}

      {error && <p className="error-text">{error}</p>}

      <button
        type="submit"
        className="btn btn-primary"
        disabled={submitting}
      >
        {submitting ? 'Uploading...' : 'Upload Photo'}
      </button>
    </form>
  );
}
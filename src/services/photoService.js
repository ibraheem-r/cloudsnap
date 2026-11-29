import { fetchAuthSession } from 'aws-amplify/auth';
import { uploadData, getUrl, remove } from 'aws-amplify/storage';

const API_BASE = import.meta.env.VITE_REST_API_URL;

async function getIdToken() {
  const session = await fetchAuthSession();
  const token = session.tokens?.idToken?.toString();
  if (!token) {
    throw new Error('No active Cognito ID token found. Please sign in again.');
  }
  return token;
}

async function apiRequest(path, options = {}) {
  const token = await getIdToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `API request failed (${res.status})`);
  }
  return data;
}

const bucketName = (import.meta.env.VITE_S3_BUCKET || '').trim();
if (!bucketName) {
  throw new Error('VITE_S3_BUCKET is missing. Check .env and restart Vite.');
}

export async function uploadPhotoToS3(file, onProgress) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = `${Date.now()}-${safeName}`;

  const operation = uploadData({
    path: ({ identityId }) => `uploads/${identityId}/${fileName}`,
    data: file,
    options: {
      contentType: file.type,
      onProgress: ({ transferredBytes, totalBytes }) => {
        if (onProgress && totalBytes) {
          onProgress(Math.round((transferredBytes / totalBytes) * 100));
        }
      },
    },
  });

  const result = await operation.result;
  return result.path;
}

export async function getPhotoUrl(s3Key) {
  const { url } = await getUrl({ path: s3Key });
  return url.toString();
}

export async function deletePhotoFromS3(s3Key) {
  await remove({ path: s3Key });
}

export async function fetchPhotos({ mineOnly = false, mine = false } = {}) {
  const query = mineOnly || mine ? '?mine=true' : '';
  const data = await apiRequest(`/photos${query}`, { method: 'GET' });
  return data.photos || [];
}

export async function createPhotoMetadata({ title, description, s3Key }) {
  const data = await apiRequest('/photos', {
    method: 'POST',
    body: JSON.stringify({ title, description, s3Key }),
  });
  return data.photo;
}

export async function deletePhotoMetadata(photoId) {
  return apiRequest(`/photos/${encodeURIComponent(photoId)}`, { method: 'DELETE' });
}

export async function deletePhoto(photoId, s3Key) {
  await deletePhotoMetadata(photoId);
  if (s3Key) {
    try {
      await deletePhotoFromS3(s3Key);
    } catch (err) {
      console.warn('S3 object removal skipped or failed:', err);
    }
  }
}
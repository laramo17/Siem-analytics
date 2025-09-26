// Upload API service
import { API_BASE_URL, authHeader } from './config';

const UPLOAD_URL = `${API_BASE_URL}/upload`;

export async function uploadFile(file, token) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Upload failed');
  }
  return data;
}

export default { uploadFile };

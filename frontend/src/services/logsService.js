// Logs API service
import { API_BASE_URL, authHeader } from './config';

const LOGS_URL = `${API_BASE_URL}/logs`;

export async function fetchAnalytics(fileId, token) {
  const res = await fetch(`${LOGS_URL}/${fileId}`, {
    headers: { ...authHeader(token) },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Failed to fetch analytics');
  }
  return data;
}

export default { fetchAnalytics };

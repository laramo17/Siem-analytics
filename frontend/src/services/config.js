// Centralized API configuration
const defaultBase = 'http://localhost:5000/api';

export const API_BASE_URL = process.env.REACT_APP_API_BASE || defaultBase;

export function authHeader(token) {
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

export default { API_BASE_URL, authHeader };


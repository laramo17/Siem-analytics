// Every call to the backend goes through here
export function createApi(token, onExpired) {
  async function call(method, url, body) {
    const isFile = body instanceof FormData;
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body && !isFile) headers['Content-Type'] = 'application/json';

    let res;
    try {
      res = await fetch(`/api${url}`, { method, headers, body: isFile ? body : body && JSON.stringify(body) });
    } catch {
      throw new Error('The server cannot be reached');
    }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({ error: 'The server cannot be reached' }));
    if (res.ok) return data;
    if (res.status === 401 && token) onExpired();
    throw new Error(data.error);
  }

  return {
    signup: (email, password) => call('POST', '/auth/signup', { email, password }),
    login: (email, password) => call('POST', '/auth/login', { email, password }),
    getProfile: () => call('GET', '/auth/me'),
    updatePassword: (currentPassword, password) => call('PUT', '/auth/me', { currentPassword, password }),
    getFiles: () => call('GET', '/logs'),
    getAnalysis: (id) => call('GET', `/logs/${id}`),
    deleteFile: (id) => call('DELETE', `/logs/${id}`),
    uploadFile: (file) => {
      const form = new FormData();
      form.append('file', file);
      return call('POST', '/upload', form);
    },
  };
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const formatNumber = (value) => value.toLocaleString('en-US');

// Dates of the log are shown in UTC, as they are written in most files
export const formatLogDate = (iso) => (iso ? iso.slice(0, 19).replace('T', ' ') : 'No date');

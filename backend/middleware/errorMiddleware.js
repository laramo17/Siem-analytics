// Details of unexpected errors stay in the server console
module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'The file is larger than 10 MB' });
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Send one file, in the "file" field' });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Invalid request' });

  console.error(err);
  res.status(500).json({ error: 'Server error' });
};

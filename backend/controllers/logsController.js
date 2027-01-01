const Upload = require('../models/Upload');
const { analyzeLogs } = require('../services/logAnalyzer');
const { readText } = require('../utils/readText');

const MAX_FILES = 50;
const describe = (upload) => ({
  id: upload.id,
  filename: upload.filename,
  size: upload.fileSize,
  uploadedAt: upload.uploaded_at,
});

exports.upload = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received' });
  const { originalname, mimetype, size, buffer } = req.file;
  // A text file never contains the NUL character
  if (readText(buffer).includes('\0')) return res.status(415).json({ error: 'This is not a text file' });

  const upload = await Upload.create({
    user_id: req.user.id,
    filename: originalname.slice(0, 255),
    fileType: mimetype.slice(0, 100),
    fileSize: size,
    fileData: buffer,
  });
  res.status(201).json({ file: describe(upload) });
};

exports.list = async (req, res) => {
  const uploads = await Upload.findAll({
    where: { user_id: req.user.id },
    attributes: { exclude: ['fileData'] },
    order: [['id', 'DESC']],
    limit: MAX_FILES,
  });
  res.json({ files: uploads.map(describe) });
};

// Files of other accounts are reported as missing
exports.analyze = async (req, res) => {
  const upload = await Upload.findOne({ where: { id: req.params.id, user_id: req.user.id } });
  if (!upload) return res.status(404).json({ error: 'File not found' });
  res.json({ file: describe(upload), ...analyzeLogs(readText(upload.fileData)) });
};

exports.remove = async (req, res) => {
  const deleted = await Upload.destroy({ where: { id: req.params.id, user_id: req.user.id } });
  if (!deleted) return res.status(404).json({ error: 'File not found' });
  res.status(204).end();
};

const express = require('express');
const multer = require('multer');
const logsController = require('../controllers/logsController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  defParamCharset: 'utf8',
});

router.post('/', authMiddleware, upload.single('file'), logsController.upload);

module.exports = router;

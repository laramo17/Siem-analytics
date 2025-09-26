// const express = require('express');
// const multer = require('multer');
// const uploadController = require('../controllers/uploadController');

// const router = express.Router();

// // Use memory storage so file buffer is available
// const storage = multer.memoryStorage();
// const upload = multer({ storage });

// router.post('/', upload.single('file'), uploadController.uploadFile);

// module.exports = router;


const express = require('express');
const multer = require('multer');
const uploadController = require('../controllers/uploadController');
const authMiddleware = require('../middleware/authMiddleware'); // add this

const router = express.Router();

// Use memory storage so file buffer is available
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Protect upload route
router.post('/', authMiddleware, upload.single('file'), uploadController.uploadFile);

module.exports = router;


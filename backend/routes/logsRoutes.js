const express = require('express');
const logsController = require('../controllers/logsController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', logsController.list);
router.get('/:id', logsController.analyze);
router.delete('/:id', logsController.remove);

module.exports = router;

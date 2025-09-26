// routes/logRoutes.js
/*const express = require('express');
const { getFileContent, analyzeLogs } = require('../services/logAnalyzer');
const router = express.Router();

router.get('/analyze/:id', async (req, res) => {
  try {
    const fileId = req.params.id;
    const logText = await getFileContent(fileId);
    const results = analyzeLogs(logText);
    res.json({ alerts: results, totalAlerts: results.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
*/
// backend/routes/logsRoutes.js
// const express = require('express');
// const router = express.Router();
// const { getFileContent, analyzeLogs } = require('../services/logAnalyzer');
// const authMiddleware = require('../middleware/authMiddleware');
// const Upload = require('../models/Upload'); // make sure this is imported

// router.get('/:fileId', authMiddleware, async (req, res) => {
//   try {
//     const fileId = req.params.fileId;
//     const userId = req.user?.id; // safe optional chaining

//     if (!userId) return res.status(401).json({ message: 'User not authenticated' });

//     const upload = await Upload.findByPk(fileId);
//     if (!upload) return res.status(404).json({ message: 'File not found' });

//     if (upload.userId !== userId) return res.status(403).json({ message: 'Access denied' });

//     const logText = upload.fileData.toString('utf-8');
//     const alerts = analyzeLogs(logText);

//     res.json({
//       file: { id: upload.id, filename: upload.filename },
//       alerts,
//       ipStats: {} // optional: you can add your IP stats here
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: 'Server error' });
//   }
// });

// module.exports = router;







// const express = require('express');
// const router = express.Router();
// const { getFileContent, analyzeLogs } = require('../services/logAnalyzer');
// const authMiddleware = require('../middleware/authMiddleware');
// const Upload = require('../models/Upload'); // make sure you import your model

// // GET /api/logs/:fileId
// router.get('/:fileId', authMiddleware, async (req, res, next) => {
//   try {
//     const fileId = req.params.fileId;
//     const userId = req.user.id; // provided by authMiddleware

//     const upload = await Upload.findByPk(fileId);
//     if (!upload) return res.status(404).json({ message: 'File not found' });

//     // Security check: file must belong to the user
//     if (upload.userId !== userId) {
//       return res.status(403).json({ message: 'Access denied' });
//     }

//     const logText = upload.fileData.toString('utf-8');
//     const alerts = analyzeLogs(logText);

//     res.json({
//       file: { id: upload.id, filename: upload.filename },
//       alerts,
//       summary: { totalEvents: alerts.length }
//     });
//   } catch (err) {
//     next(err); // will be caught by errorMiddleware
//   }
// });

// module.exports = router;




const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const Upload = require('../models/Upload');
const { analyzeLogs } = require('../services/logAnalyzer');

// GET /api/logs/:fileId
router.get('/:fileId', authMiddleware, async (req, res, next) => {
  try {
    const fileId = req.params.fileId;
    const userId = req.user.id;

    const upload = await Upload.findByPk(fileId);
    if (!upload) return res.status(404).json({ message: 'File not found' });

    // Only allow the owner to fetch
    if (upload.user_id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const logText = upload.fileData.toString('utf-8');
    const analysis = analyzeLogs(logText);

    res.json({
      file: { id: upload.id, filename: upload.filename },
      alerts: analysis.alerts,
      ipStats: analysis.ipStats,
      summary: analysis.summary,
      traffic: analysis.traffic,
      attackSources: analysis.attackSources,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;


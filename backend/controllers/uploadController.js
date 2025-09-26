// const Upload = require('../models/Upload');

// exports.uploadFile = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ message: 'No file uploaded' });
//     }

//     const newFile = await Upload.create({
//       user_id: 1, // Replace with logged-in user ID
//       filename: req.file.originalname,
//       fileType: req.file.mimetype,
//       fileSize: req.file.size,
//       fileData: req.file.buffer
//     });

//     res.status(200).json({
//       message: 'File uploaded successfully',
//       file: {
//         id: newFile.id,
//         filename: newFile.filename
//       }
//     });
//   } catch (error) {
//     console.error('Upload error:', error);
//     res.status(500).json({ message: 'Error uploading file', error: error.message });
//   }
// };

const Upload = require('../models/Upload');

exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const newUpload = await Upload.create({
      filename: req.file.originalname,
      fileType: req.file.mimetype,     // MIME type
      fileSize: req.file.size,         // size in bytes
      fileData: req.file.buffer,  
      user_id: req.user.id,           // user who uploaded
      alerts: [],
      ipStats: {}
    });

    res.json({ message: 'File uploaded successfully', file: newUpload });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Upload failed', details: err.errors || err.message });
  }
};




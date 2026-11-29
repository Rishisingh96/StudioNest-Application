const multer = require('multer');
const path = require('path');

// Configure memory storage for file uploads
const storage = multer.memoryStorage();

// File filter to accept only PDFs and images
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, JPG, and PNG files are allowed.'), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit per file
  },
  fileFilter: fileFilter
});

// Middleware for multiple file upload
const uploadMultiple = upload.array('files', 10); // Max 10 files

module.exports = { uploadMultiple };

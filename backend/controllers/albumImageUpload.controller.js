const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure storage for album images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/album-images/';
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for images
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, JPG, PNG, and WebP files are allowed.'), false);
  }
};

// Configure multer for album image uploads
const uploadAlbumImagesMiddleware = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
    files: 1000 // Maximum 1000 files
  },
  fileFilter: fileFilter
});

// Upload album images controller
const uploadAlbumImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: 'No files uploaded',
        success: false,
        uploadedFiles: []
      });
    }

    // Create array of uploaded file paths
    const uploadedFiles = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      url: `/uploads/album-images/${file.filename}`
    }));

    res.json({
      message: 'Images uploaded successfully',
      success: true,
      data: {
        totalImages: uploadedFiles.length,
        uploadedFiles
      }
    });

  } catch (error) {
    console.error('Error uploading album images:', error);
    res.status(500).json({
      message: 'Error uploading images',
      success: false,
      error: error.message
    });
  }
};

// Delete uploaded image
const deleteAlbumImage = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join('uploads/album-images', filename);

    // Check if file exists
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({
        message: 'Image deleted successfully',
        success: true
      });
    } else {
      res.status(404).json({
        message: 'Image not found',
        success: false
      });
    }

  } catch (error) {
    console.error('Error deleting album image:', error);
    res.status(500).json({
      message: 'Error deleting image',
      success: false,
      error: error.message
    });
  }
};

// Get uploaded images info
const getAlbumImages = async (req, res) => {
  try {
    const uploadDir = 'uploads/album-images/';
    
    if (!fs.existsSync(uploadDir)) {
      return res.json({
        success: true,
        data: {
          totalImages: 0,
          images: []
        }
      });
    }

    const files = fs.readdirSync(uploadDir);
    const images = files.map(filename => {
      const filePath = path.join(uploadDir, filename);
      const stats = fs.statSync(filePath);
      
      return {
        filename,
        url: `/uploads/album-images/${filename}`,
        size: stats.size,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime
      };
    });

    res.json({
      success: true,
      data: {
        totalImages: images.length,
        images
      }
    });

  } catch (error) {
    console.error('Error getting album images:', error);
    res.status(500).json({
      message: 'Error getting images',
      success: false,
      error: error.message
    });
  }
};

module.exports = {
  uploadAlbumImagesMiddleware: uploadAlbumImagesMiddleware.array('images', 1000), // Up to 1000 images
  uploadAlbumImages,
  deleteAlbumImage,
  getAlbumImages
};

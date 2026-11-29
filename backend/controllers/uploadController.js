const { calculatePagesFromFiles } = require('../services/document/uploadService');

// Calculate pages from uploaded PDF files using memory storage
const calculatePages = async (req, res) => {
  try {
    console.log('[NotesPrinting] Files received:', req.files ? req.files.length : 0);
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ 
        message: 'No files uploaded',
        totalPages: 0,
        uploadedFiles: []
      });
    }

    const { totalPages, uploadedFiles } = await calculatePagesFromFiles(req.files);

    console.log(`[NotesPrinting] Final results - Total pages: ${totalPages}, Total files: ${uploadedFiles.length}`);
    console.log('[NotesPrinting] Processed files:', uploadedFiles);
    
    res.json({
      totalPages,
      uploadedFiles
    });

  } catch (error) {
    console.error('[NotesPrinting] Error in calculatePages:', error);
    res.status(500).json({ 
      message: 'Error processing files',
      totalPages: 0,
      uploadedFiles: []
    });
  }
};

module.exports = { calculatePages };

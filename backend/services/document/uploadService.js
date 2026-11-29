const { PDFParse } = require('pdf-parse');

const parsePdfPages = async (file) => {
  try {
    const parser = new PDFParse({ data: file.buffer });
    const pdfInfo = await parser.getInfo();
    await parser.destroy();

    const pageCount = Number(pdfInfo?.total) || 0;
    if (pageCount <= 0) {
      throw new Error('Could not determine PDF page count');
    }
    return pageCount;
  } catch (error) {
    console.error(`[NotesPrinting] Error parsing PDF: ${file.originalname}`);
    console.error('[NotesPrinting] Error message:', error.message);
    return 1;
  }
};

const getPageCountForFile = async (file) => {
  if (file.mimetype === 'application/pdf') {
    return parsePdfPages(file);
  }
  if (file.mimetype.startsWith('image/')) {
    return 1;
  }
  return 1;
};

const calculatePagesFromFiles = async (files) => {
  if (!files || files.length === 0) {
    return {
      totalPages: 0,
      uploadedFiles: []
    };
  }

  let totalPages = 0;
  const uploadedFiles = [];

  for (const file of files) {
    const pageCount = await getPageCountForFile(file);
    totalPages += pageCount;
    uploadedFiles.push({
      originalName: file.originalname,
      pages: pageCount,
      size: file.size,
      mimetype: file.mimetype
    });
  }

  return { totalPages, uploadedFiles };
};

module.exports = {
  calculatePagesFromFiles
};

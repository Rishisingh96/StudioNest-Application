const createServiceError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const mapNotesFiles = (files) => {
  if (!Array.isArray(files)) return [];
  return files.map((file) => ({
    originalName: file?.originalName || '',
    filename: file?.filename || '',
    path: file?.path || '',
    size: Number(file?.size) || 0,
    mimetype: file?.mimetype || '',
    pages: Number(file?.pages) || 0,
    pdfUrl: file?.pdfUrl || file?.url || '',
    imageUrl: file?.imageUrl || file?.url || '',
    publicId: file?.publicId || ''
  }));
};

const mapPhotoItems = (photos) => {
  if (!Array.isArray(photos) || photos.length === 0) {
    throw createServiceError('At least one photo is required', 400);
  }

  return photos.map((photo) => ({
    size: photo?.size || '',
    combo: photo?.combo || '',
    quantity: Number(photo?.quantity) || 0,
    price: Number(photo?.price) || 0,
    fileName: photo?.fileName || ''
  }));
};

const buildNotesPrintingData = ({ printType, totalPages, files }) => ({
  printType,
  totalPages: Number(totalPages) || 0,
  files: mapNotesFiles(files)
});

const buildPhotoPrintingData = ({ photos }) => ({
  photos: mapPhotoItems(photos)
});

module.exports = {
  createServiceError,
  buildNotesPrintingData,
  buildPhotoPrintingData
};

// Middleware to handle file data from frontend
const handleFileData = (req, res, next) => {
  if (!req.body) {
    req.body = {};
    return next();
  }

  // If files are sent as JSON data (from frontend), parse them
  if (req.body.files && typeof req.body.files === 'string') {
    try {
      req.body.files = JSON.parse(req.body.files);
    } catch (error) {
      console.error('Error parsing files data:', error);
    }
  }
  next();
};

module.exports = { handleFileData };

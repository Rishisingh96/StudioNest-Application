const albumService = require('../services/AlbumCreation/album.service');
const { calculateSheetsAndPrice } = require('../utils/calculateAlbum');

const createAlbumOrderCalculation = async (req, res) => {
  try {
    const { albumType, totalImages } = req.body;

    if (!albumType) {
      return res.status(400).json({ message: 'albumType is required' });
    }

    if (totalImages === undefined || Number(totalImages) < 0) {
      return res.status(400).json({ message: 'totalImages must be a positive number' });
    }

    const album = await albumService.findAlbumByType(albumType);
    if (!album) {
      return res.status(404).json({ message: 'Album type not found' });
    }

    const calculation = calculateSheetsAndPrice({
      totalImages: Number(totalImages),
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet
    });

    return res.json({
      albumType: album.albumType,
      totalImages: Number(totalImages),
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: calculation.pricePerSheet,
      sheets: calculation.sheets,
      totalPrice: calculation.totalPrice
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createAlbumOrderCalculation
};

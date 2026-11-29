const albumService = require('../services/AlbumCreation/album.service');

const getAlbums = async (req, res) => {
  try {
    const data = await albumService.getAllAlbums();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const calculatePrice = async (req, res) => {
  try {
    const { albumId, totalImages } = req.body;
    if (!albumId && albumId !== 0) {
      return res.status(400).json({ message: 'albumId is required' });
    }

    const result = await albumService.calculateAlbumPrice(albumId, totalImages);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createAlbum = async (req, res) => {
  try {
    const data = req.body;
    const album = await albumService.createAlbum(data);
    res.json(album);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAlbumById = async (req, res) => {
  try {
    const album = await albumService.getAlbumById(req.params.id);
    res.json(album);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateAlbum = async (req, res) => {
  try {
    const album = await albumService.updateAlbum(req.params.id, req.body);
    res.json(album);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteAlbum = async (req, res) => {
  try {
    await albumService.deleteAlbum(req.params.id);
    res.json({ message: 'Album deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAlbums,
  calculatePrice,
  createAlbum,
  getAlbumById,
  updateAlbum,
  deleteAlbum
};
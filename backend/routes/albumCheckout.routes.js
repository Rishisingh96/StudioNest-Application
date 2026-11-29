const express = require('express');
const { createAlbumOrderCalculation } = require('../controllers/albumCheckout.controller');

const router = express.Router();

router.post('/', createAlbumOrderCalculation);

module.exports = router;

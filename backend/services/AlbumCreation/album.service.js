const Album = require('../../models/Album');
const { calculateSheetsAndPrice } = require('../../utils/calculateAlbum');

const localAlbumImageCatalog = {
    karizma: [
        '/Karizma-album/karizma-album Collection 1.jpg',
        '/Karizma-album/karizma-album Collection 2.jpg',
        '/Karizma-album/karizma-album Collection 3.jpg',
        '/Karizma-album/karizma-album Collection 4.jpg',
        '/Karizma-album/karizma-album Collection 5.jpg',
        '/Karizma-album/karizma-album Collection 6.jpg'
    ],
    normal: [
        '/Normal-album/Normal-album -1.jpg',
        '/Normal-album/Normal-album -2.jpg',
        '/Normal-album/Normal-album -3.jpg',
        '/Normal-album/Normal-album -4.jpg',
        '/Normal-album/Normal-album -5.jpg',
        '/Normal-album/Normal-album -6.jpg'
    ],
    digital: [
        '/Digital Photo Album/Digital-Photo-1.jpg',
        '/Digital Photo Album/Digital-Photo-2.jpg',
        '/Digital Photo Album/Digital-Photo-3.jpg',
        '/Digital Photo Album/Digital-Photo-4.jpg',
        '/Digital Photo Album/Digital-Photo-5.jpg',
        '/Digital Photo Album/Digital-Photo-6.jpg'
    ],
    matte: [
        '/Matte  Glossy Album/Matte - Album - 1.jpg',
        '/Matte  Glossy Album/Matte - Album - 2.jpg',
        '/Matte  Glossy Album/Matte - Album - 3.jpg',
        '/Matte  Glossy Album/Matte - Album - 4.jpg'
    ],
    glossy: [
        '/Matte  Glossy Album/Matte - Album - 1.jpg',
        '/Matte  Glossy Album/Matte - Album - 2.jpg',
        '/Matte  Glossy Album/Matte - Album - 3.jpg',
        '/Matte  Glossy Album/Matte - Album - 4.jpg'
    ],
    canvera: [
        '/Canvera Album/Canvera Album - 1.jpg',
        '/Canvera Album/Canvera Album - 2.jpg',
        '/Canvera Album/Canvera Album - 3.jpg'
    ],
    mini: [
        '/Mini Album  Pocket Album/Mini-Album - 1.jpg',
        '/Mini Album  Pocket Album/Mini-Album - 2.jpg',
        '/Mini Album  Pocket Album/Mini-Album - 3.jpg',
        '/Mini Album  Pocket Album/Mini-Album - 4.jpg',
        '/Mini Album  Pocket Album/Mini-Album - 5.jpg',
        '/Mini Album  Pocket Album/Mini-Album - 6.jpg'
    ],
    flush: [
        '/Flush Mount Album/Flush Mount Album -1.jpg',
        '/Flush Mount Album/Flush Mount Album -2.jpg',
        '/Flush Mount Album/Flush Mount Album -3.jpg',
        '/Flush Mount Album/Flush Mount Album -4.jpg',
        '/Flush Mount Album/Flush Mount Album -5.jpg',
        '/Flush Mount Album/Flush Mount Album -6.jpg'
    ]
};

const resolveLocalPreviewImages = (album) => {
    const fingerprint = `${album.albumType || ''} ${album.type || ''} ${album.name || ''}`.toLowerCase();
    const matchKey = Object.keys(localAlbumImageCatalog).find((key) => fingerprint.includes(key));
    return matchKey ? localAlbumImageCatalog[matchKey] : null;
};

const sanitizeLocalImagePaths = (images) => {
    if (!Array.isArray(images)) return [];
    return images.filter((imagePath) => typeof imagePath === 'string' && imagePath.startsWith('/'));
};

const defaultAlbumConfigs = [
    {
        name: 'Karizma Album',
        albumType: 'Karizma',
        imagesPerSheet: 3,
        pricePerSheet: 100,
        previewImages: [
            '/Karizma-album/karizma-album Collection 1.jpg',
            '/Karizma-album/karizma-album Collection 2.jpg',
            '/Karizma-album/karizma-album Collection 3.jpg',
            '/Karizma-album/karizma-album Collection 4.jpg',
            '/Karizma-album/karizma-album Collection 5.jpg',
            '/Karizma-album/karizma-album Collection 6.jpg'
        ]
    },
    {
        name: 'Normal Photo Album',
        albumType: 'Normal',
        imagesPerSheet: 6,
        pricePerSheet: 40,
        previewImages: [
            '/Normal-album/Normal-album -1.jpg',
            '/Normal-album/Normal-album -2.jpg',
            '/Normal-album/Normal-album -3.jpg',
            '/Normal-album/Normal-album -4.jpg',
            '/Normal-album/Normal-album -5.jpg',
            '/Normal-album/Normal-album -6.jpg'
        ]
    },
    {
        name: 'Digital Photo Album',
        albumType: 'Digital',
        imagesPerSheet: 4,
        pricePerSheet: 70,
        previewImages: [
            '/Digital Photo Album/Digital-Photo-1.jpg',
            '/Digital Photo Album/Digital-Photo-2.jpg',
            '/Digital Photo Album/Digital-Photo-3.jpg',
            '/Digital Photo Album/Digital-Photo-4.jpg',
            '/Digital Photo Album/Digital-Photo-5.jpg',
            '/Digital Photo Album/Digital-Photo-6.jpg'
        ]
    },
    {
        name: 'Matte Album',
        albumType: 'Matte',
        imagesPerSheet: 4,
        pricePerSheet: 80,
        previewImages: [
            '/Matte  Glossy Album/Matte - Album - 1.jpg',
            '/Matte  Glossy Album/Matte - Album - 2.jpg',
            '/Matte  Glossy Album/Matte - Album - 3.jpg',
            '/Matte  Glossy Album/Matte - Album - 4.jpg'
        ]
    },
    {
        name: 'Glossy Album',
        albumType: 'Glossy',
        imagesPerSheet: 4,
        pricePerSheet: 75,
        previewImages: [
            '/Matte  Glossy Album/Matte - Album - 1.jpg',
            '/Matte  Glossy Album/Matte - Album - 2.jpg',
            '/Matte  Glossy Album/Matte - Album - 3.jpg',
            '/Matte  Glossy Album/Matte - Album - 4.jpg'
        ]
    },
    {
        name: 'Canvera Album',
        albumType: 'Canvera',
        imagesPerSheet: 3,
        pricePerSheet: 120,
        previewImages: [
            '/Canvera Album/Canvera Album - 1.jpg',
            '/Canvera Album/Canvera Album - 2.jpg',
            '/Canvera Album/Canvera Album - 3.jpg'
        ]
    },
    {
        name: 'Flush Mount Album',
        albumType: 'Flush Mount',
        imagesPerSheet: 2,
        pricePerSheet: 150,
        previewImages: [
            '/Flush Mount Album/Flush Mount Album -1.jpg',
            '/Flush Mount Album/Flush Mount Album -2.jpg',
            '/Flush Mount Album/Flush Mount Album -3.jpg',
            '/Flush Mount Album/Flush Mount Album -4.jpg',
            '/Flush Mount Album/Flush Mount Album -5.jpg',
            '/Flush Mount Album/Flush Mount Album -6.jpg'
        ]
    }
];

const toClientAlbum = (album, index) => {
    const folderId = Number(album.folderId || index + 1);
    const localPreviewImages = resolveLocalPreviewImages(album);
    const dbPreviewImagesRaw = (
        (Array.isArray(album.previewImages) && album.previewImages.length > 0 && album.previewImages) ||
        (Array.isArray(album.sampleImages) && album.sampleImages.length > 0 && album.sampleImages) ||
        (Array.isArray(album.images) && album.images.length > 0 && album.images) ||
        null
    );
    const dbPreviewImages = sanitizeLocalImagePaths(dbPreviewImagesRaw);
    const fallbackPreviewImages = Array.from({ length: 6 }, (_, imageIndex) => `/albums/${folderId}/${imageIndex + 1}.jpg`);

    return {
        _id: album._id ? String(album._id) : String(folderId),
        albumType: album.albumType || album.type || album.name,
        name: album.name,
        imagesPerSheet: Number(album.imagesPerSheet),
        pricePerSheet: Number(album.pricePerSheet),
        folderId,
        // Always prefer frontend/public category images.
        previewImages: localPreviewImages || dbPreviewImages || fallbackPreviewImages
    };
};

const getAllAlbums = async () => {
    const dbAlbums = await Album.find().lean();
    const sourceAlbums = dbAlbums.length > 0 ? dbAlbums : defaultAlbumConfigs;
    return sourceAlbums.map(toClientAlbum);
};

const findAlbumByType = async (albumType) => {
    const albums = await getAllAlbums();
    return albums.find((album) => album.albumType.toLowerCase() === String(albumType || '').toLowerCase());
};

const calculateAlbumPrice = async (albumId, totalImages) => {
    const albums = await getAllAlbums();
    const album = albums.find((item) => item._id === String(albumId) || item.albumType.toLowerCase() === String(albumId).toLowerCase());

    if (!album) throw new Error('Album not found');

    const result = calculateSheetsAndPrice({
        totalImages, 
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: album.pricePerSheet
    });

    return {
        albumName: album.name, 
        totalImages,
        imagesPerSheet: album.imagesPerSheet,
        sheets: result.sheets,
        pricePerSheet: result.pricePerSheet,
        totalPrice: result.totalPrice
    };
};

const createAlbum = async (data) =>{
    const album = await Album.create(data);
    return album; 
}

const getAlbumById = async (id) => {
    const album = await Album.findById(id);
    if (!album) throw new Error('Album not found');
    return album;
};

const updateAlbum = async (id, data) => {
    const album = await Album.findByIdAndUpdate(id, data, { new: true });
    if (!album) throw new Error('Album not found');
    return album;
};

const deleteAlbum = async (id) => {
    const album = await Album.findByIdAndDelete(id);
    if (!album) throw new Error('Album not found');
    return album;
};

module.exports = {
    getAllAlbums,
    findAlbumByType,
    calculateAlbumPrice,
    createAlbum,
    getAlbumById,
    updateAlbum,
    deleteAlbum
};
const mongoose = require('mongoose');
const Album = require('../models/Album');
require('dotenv').config();

// Sample album data
const albums = [
  {
    name: 'Karizma Album',
    type: 'Premium',
    description: 'Premium quality album with professional printing and binding. Perfect for wedding and special occasions.',
    imagesPerSheet: 3,
    pricePerSheet: 100,
    isRecommended: true,
    sampleImages: [
      'https://picsum.photos/seed/karizma1/400/300.jpg',
      'https://picsum.photos/seed/karizma2/400/300.jpg',
      'https://picsum.photos/seed/karizma3/400/300.jpg',
      'https://picsum.photos/seed/karizma4/400/300.jpg',
      'https://picsum.photos/seed/karizma5/400/300.jpg'
    ]
  },
  {
    name: 'Normal Photo Album',
    type: 'Standard',
    description: 'Standard photo album with good quality printing. Ideal for everyday memories and family photos.',
    imagesPerSheet: 6,
    pricePerSheet: 40,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/normal1/400/300.jpg',
      'https://picsum.photos/seed/normal2/400/300.jpg',
      'https://picsum.photos/seed/normal3/400/300.jpg'
    ]
  },
  {
    name: 'Digital Photo Album',
    type: 'Digital',
    description: 'Modern digital album with high-resolution printing on premium paper. Great for professional portfolios.',
    imagesPerSheet: 4,
    pricePerSheet: 70,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/digital1/400/300.jpg',
      'https://picsum.photos/seed/digital2/400/300.jpg',
      'https://picsum.photos/seed/digital3/400/300.jpg',
      'https://picsum.photos/seed/digital4/400/300.jpg'
    ]
  },
  {
    name: 'Matte Album',
    type: 'Premium',
    description: 'Elegant matte finish album with non-reflective pages. Perfect for artistic and professional photography.',
    imagesPerSheet: 4,
    pricePerSheet: 80,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/matte1/400/300.jpg',
      'https://picsum.photos/seed/matte2/400/300.jpg',
      'https://picsum.photos/seed/matte3/400/300.jpg'
    ]
  },
  {
    name: 'Glossy Album',
    type: 'Premium',
    description: 'Vibrant glossy finish album with enhanced color reproduction. Ideal for colorful and dynamic photos.',
    imagesPerSheet: 4,
    pricePerSheet: 75,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/glossy1/400/300.jpg',
      'https://picsum.photos/seed/glossy2/400/300.jpg',
      'https://picsum.photos/seed/glossy3/400/300.jpg'
    ]
  },
  {
    name: 'Canvera Album',
    type: 'Premium',
    description: 'Luxury Canvera album with world-class printing quality. The ultimate choice for premium photography.',
    imagesPerSheet: 3,
    pricePerSheet: 120,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/canvera1/400/300.jpg',
      'https://picsum.photos/seed/canvera2/400/300.jpg',
      'https://picsum.photos/seed/canvera3/400/300.jpg',
      'https://picsum.photos/seed/canvera4/400/300.jpg'
    ]
  },
  {
    name: 'Mini Album',
    type: 'Compact',
    description: 'Compact and portable mini album perfect for quick memories and pocket-sized photo collections.',
    imagesPerSheet: 2,
    pricePerSheet: 30,
    isRecommended: false,
    sampleImages: [
      'https://picsum.photos/seed/mini1/400/300.jpg',
      'https://picsum.photos/seed/mini2/400/300.jpg'
    ]
  }
];

// Seed function
const seedAlbums = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/StudioNest');
    console.log('Connected to MongoDB');

    // Clear existing albums
    await Album.deleteMany({});
    console.log('Cleared existing albums');

    // Insert new albums
    const insertedAlbums = await Album.insertMany(albums);
    console.log(`Inserted ${insertedAlbums.length} albums`);

    // Display inserted albums
    console.log('\n=== Inserted Albums ===');
    insertedAlbums.forEach((album, index) => {
      console.log(`${index + 1}. ${album.name} - ${album.type} - Rs.${album.pricePerSheet}/sheet (${album.imagesPerSheet} images/sheet)`);
    });

    console.log('\nAlbum seeding completed successfully!');

  } catch (error) {
    console.error('Error seeding albums:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
};

// Run seed function
if (require.main === module) {
  seedAlbums();
}

module.exports = seedAlbums;

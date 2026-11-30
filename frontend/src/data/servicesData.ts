export interface SubService {
  id: string;
  title: string;
  description: string;
  icon: string;
  features: string[];
}

export interface ServiceCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  route: string;
  image: string;
  subServices: SubService[];
}

export const servicesData: ServiceCategory[] = [
  {
    id: 'document',
    title: 'Document Services',
    description: 'Professional document printing and processing services',
    icon: '📄',
    color: '#3B82F6',
    route: '/studio/document',
    image: '/Normal-album/Normal-album -1.jpg',
    subServices: [
      {
        id: 'notes-printing',
        title: 'Notes Printing',
        description: 'Upload and print your notes, assignments, and study materials',
        icon: '📝',
        features: ['PDF Upload', 'Multiple Page Options', 'Color/B&W Printing', 'Binding Available'],
      },
      {
        id: 'photocopy',
        title: 'Photocopy',
        description: 'High-quality photocopying services for all your documents',
        icon: '📋',
        features: ['Black & White', 'Color Copying', 'Various Sizes', 'Bulk Discounts'],
      },
      {
        id: 'photo-printing',
        title: 'Photo Printing',
        description: 'Upload your photos and print them in multiple sizes',
        icon: '🖼️',
        features: ['Up to 4 Photos', 'Multiple Size Options', 'Live Price Calculation', 'Per Photo Quantity'],
      },
    ],
  },
  {
    id: 'photo-album',
    title: 'Photo & Album Services',
    description: 'Create beautiful photo albums and prints',
    icon: '📷',
    color: '#10B981',
    route: '/studio/photo-album',
    image: '/Karizma-album/karizma-album Collection 1.jpg',
    subServices: [
      {
        id: 'photo-printing',
        title: 'Photo Printing',
        description: 'High-quality photo printing in various sizes',
        icon: '🖼️',
        features: ['Multiple Sizes', 'Glossy/Matte', 'Border Options', 'Bulk Pricing'],
      },
      {
        id: 'album-creation',
        title: 'Album Creation',
        description: 'Custom photo albums with professional binding',
        icon: '📖',
        features: ['Custom Covers', 'Various Layouts', 'Professional Binding', 'Gift Wrapping'],
      },
      {
        id: 'digital-restoration',
        title: 'Digital Restoration',
        description: 'Restore and enhance old photos',
        icon: '✨',
        features: ['Color Correction', 'Damage Repair', 'Enhancement', 'Digital Delivery'],
      },
    ],
  },
  {
    id: 'event-printing',
    title: 'Custom Design & Event Printing',
    description: 'Professional printing for events and special occasions',
    icon: '🎨',
    color: '#F59E0B',
    route: '/studio/event-printing',
    image: '/Digital Photo Album/Digital-Photo-1.jpg',
    subServices: [
      {
        id: 'invitation-cards',
        title: 'Invitation Cards',
        description: 'Custom invitation cards for weddings, birthdays, and events',
        icon: '💌',
        features: ['Custom Designs', 'Premium Paper', 'Envelope Options', 'Bulk Orders'],
      },
      {
        id: 'banners-posters',
        title: 'Banners & Posters',
        description: 'Large format printing for events and promotions',
        icon: '🪧',
        features: ['Various Sizes', 'Weather Resistant', 'High Resolution', 'Installation Help'],
      },
      {
        id: 'event-materials',
        title: 'Event Materials',
        description: 'Complete printing solutions for events',
        icon: '🎉',
        features: ['Programs', 'Menus', 'Place Cards', 'Thank You Cards'],
      },
    ],
  },
  {
    id: 'gift-printing',
    title: 'Custom Gift Printing',
    description: 'Personalized gifts with custom printing',
    icon: '🎁',
    color: '#EF4444',
    route: '/studio/gift-printing',
    image: '/Canvera Album/Canvera Album - 1.jpg',
    subServices: [
      {
        id: 'custom-mugs',
        title: 'Custom Mugs',
        description: 'Personalized mugs with your designs and photos',
        icon: '☕',
        features: ['Photo Printing', 'Text Options', 'Multiple Sizes', 'Gift Boxes'],
      },
      {
        id: 'tshirt-printing',
        title: 'T-Shirt Printing',
        description: 'Custom t-shirts with your designs',
        icon: '👕',
        features: ['Various Colors', 'Multiple Sizes', 'DTG Printing', 'Bulk Orders'],
      },
      {
        id: 'phone-cases',
        title: 'Phone Cases',
        description: 'Custom phone cases with personalized designs',
        icon: '📱',
        features: ['All Models', 'Photo Printing', 'Text Options', 'Protective'],
      },
    ],
  },
];

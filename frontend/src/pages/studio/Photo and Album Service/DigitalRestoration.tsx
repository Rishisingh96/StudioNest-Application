import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const DigitalRestoration: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="digital-restoration"
    backPath="/studio/photo-album"
    backLabel="Back to Photo & Album Services"
    icon="✨"
    title="Digital Photo Restoration"
    description="Restore, colorize, and enhance old, damaged, or faded photographs."
    variantLabel="Restoration Package"
    variants={[
      { label: 'Minor Scratch & Dust Cleanup', unitPrice: 249 },
      { label: 'Full Torn Photo Restoration', unitPrice: 499 },
      { label: 'Colorization + High-Res Print Ready', unitPrice: 799 },
    ]}
    notesPlaceholder="Describe damage areas, preferred background/colorization tones, and print size..."
  />
);

export default DigitalRestoration;

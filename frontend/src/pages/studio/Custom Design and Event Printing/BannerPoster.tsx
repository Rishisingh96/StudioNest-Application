import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const BannerPoster: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="banner-poster"
    backPath="/studio/event-printing"
    backLabel="Back to Event Printing"
    icon="🪧"
    title="Banners & Posters"
    description="High-resolution flex banners, standees, vinyl posters, and signage for events."
    variantLabel="Banner / Poster Format"
    variants={[
      { label: 'A2 Vinyl Poster (16.5 x 23.4 in)', unitPrice: 180 },
      { label: 'Flex Banner (3 x 6 ft)', unitPrice: 350 },
      { label: 'Roll-Up Standee (3 x 6 ft with Stand)', unitPrice: 1250 },
      { label: 'Backdrop Flex (8 x 10 ft)', unitPrice: 1400 },
    ]}
    notesPlaceholder="Provide exact text, dimensions, grommet/eyelets preference, and event date..."
  />
);

export default BannerPoster;

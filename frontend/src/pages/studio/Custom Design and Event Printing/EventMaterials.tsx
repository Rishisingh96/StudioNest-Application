import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const EventMaterials: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="event-materials"
    backPath="/studio/event-printing"
    backLabel="Back to Event Printing"
    icon="🎉"
    title="Event Materials & Collateral"
    description="Programs, event badges, table tents, certificates, and presentation kits."
    variantLabel="Collateral Package"
    minQuantity={10}
    variants={[
      { label: 'ID Badges with Lanyards (per piece)', unitPrice: 45 },
      { label: 'A4 Textured Certificates (per piece)', unitPrice: 30 },
      { label: 'Table Tents / Menu Cards (per piece)', unitPrice: 55 },
      { label: 'Event Brochure / Folder Kit (per piece)', unitPrice: 85 },
    ]}
    notesPlaceholder="Specify event name, branding colors, paper thickness, and delivery timeline..."
  />
);

export default EventMaterials;

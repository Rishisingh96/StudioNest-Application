import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const TShirtPrinting: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="tshirt-printing"
    backPath="/studio/gift-printing"
    backLabel="Back to Gift Printing"
    icon="👕"
    title="Custom T-Shirt & Apparel Printing"
    description="Direct-to-garment (DTG), vinyl, and screen printing on 100% bio-wash cotton tees."
    variantLabel="Apparel & Print Style"
    variants={[
      { label: '180 GSM Cotton Tee - Front Print', unitPrice: 399 },
      { label: '180 GSM Cotton Tee - Front & Back Print', unitPrice: 499 },
      { label: 'Oversized 240 GSM Streetwear Tee', unitPrice: 649 },
      { label: 'Custom Printed Hoodie (Fleece)', unitPrice: 999 },
    ]}
    notesPlaceholder="Specify sizes (S/M/L/XL/XXL breakdown), T-shirt color, and print placement..."
  />
);

export default TShirtPrinting;

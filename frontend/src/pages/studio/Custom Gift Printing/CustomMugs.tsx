import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const CustomMugs: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="custom-mug"
    backPath="/studio/gift-printing"
    backLabel="Back to Gift Printing"
    icon="☕"
    title="Custom Ceramic Mug Printing"
    description="Personalized coffee mugs with your favourite photos, quotes, and company logos."
    variantLabel="Mug Style"
    variants={[
      { label: 'Classic White Ceramic Mug (330ml)', unitPrice: 249 },
      { label: 'Color-Inside Handle Mug (330ml)', unitPrice: 299 },
      { label: 'Heat-Sensitive Magic Mug (330ml)', unitPrice: 399 },
      { label: 'Insulated Travel Flask (500ml)', unitPrice: 599 },
    ]}
    notesPlaceholder="Mention custom quote/name to print, gift wrap notes, or logo placement..."
  />
);

export default CustomMugs;

import React from 'react';
import CustomStudioOrderForm from '../../../components/CustomStudioOrderForm';

const InvitationCard: React.FC = () => (
  <CustomStudioOrderForm
    serviceType="invitation-card"
    backPath="/studio/event-printing"
    backLabel="Back to Event Printing"
    icon="💌"
    title="Invitation Cards"
    description="Custom wedding cards, party invites, corporate announcements, and anniversary cards."
    variantLabel="Card Stock & Finish"
    minQuantity={25}
    variants={[
      { label: '300 GSM Matte Finish + Envelope (per card)', unitPrice: 35 },
      { label: 'Metallic Pearl Finish + Gold Foil (per card)', unitPrice: 65 },
      { label: 'Luxury Boxed Wedding Invite (per set)', unitPrice: 160 },
    ]}
    notesPlaceholder="Enter event names, date, venue text, and preferred color palette..."
  />
);

export default InvitationCard;

import { BadRequestError } from './appError';

export interface CalculationInput {
  totalImages: number;
  imagesPerSheet: number;
  pricePerSheet: number;
}

export interface CalculationOutput {
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
}

export const calculateSheetsAndPrice = ({
  totalImages,
  imagesPerSheet,
  pricePerSheet,
}: CalculationInput): CalculationOutput => {
  const safeTotalImages = Number(totalImages) || 0;
  const safeImagesPerSheet = Number(imagesPerSheet) || 0;
  const safePricePerSheet = Number(pricePerSheet) || 0;

  if (safeImagesPerSheet <= 0) {
    throw new BadRequestError('imagesPerSheet must be greater than 0');
  }

  if (safeTotalImages < 0 || safePricePerSheet < 0) {
    throw new BadRequestError('totalImages and pricePerSheet cannot be negative');
  }

  const sheets = Math.ceil(safeTotalImages / safeImagesPerSheet);
  const totalPrice = sheets * safePricePerSheet;

  return {
    sheets,
    pricePerSheet: safePricePerSheet,
    totalPrice,
  };
};

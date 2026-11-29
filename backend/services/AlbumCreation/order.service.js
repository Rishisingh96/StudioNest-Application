import Album from "../../models/Album";
import { calculateSheetsAndPrice } from "../../utils/calculateAlbum";
import { calculateAlbumPrice } from "./album.service";

export const createOrder = async (albumId, images) => {
  const album = await Album.findById(albumId);

  if (!album) throw new Error("Album not found");

  const totalImages = images.length;

  const result = calculateSheetsAndPrice({
    totalImages,
    imagesPerSheet: album.imagesPerSheet,
    pricePerSheet: album.pricePerSheet,
  });

  const order = await AlbumOrder.create({
    albumId,
    images,
    totalImages,
    sheets: result.sheets,
    pricePerSheet: result.pricePerSheet,
    totalPrice: result.totalPrice,
  });

  return order;
};

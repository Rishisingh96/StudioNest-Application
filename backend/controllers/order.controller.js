import * as orderService from "../services/AlbumCreation/order.service";

export const createOrder = async (req, res) => {
  try {
    const { albumId, images } = req.body;

    const order = await orderService.createOrder(albumId, images);

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
const Studio = require('../../models/Studio');
const {
  createServiceError,
  buildNotesPrintingData,
  buildPhotoPrintingData
} = require('./documentService');

const createError = (message, statusCode = 400) => {
  return createServiceError(message, statusCode);
};

const buildOrderDataByServiceType = (body, userId) => {
  const {
    serviceType,
    printType,
    totalPrice,
    quantity,
    laminationType,
    photos
  } = body;

  if (!userId) {
    throw createError('User authentication required', 401);
  }

  if (!serviceType) {
    throw createError('Service type is required', 400);
  }

  const parsedTotalPrice = Number(totalPrice);
  if (!Number.isFinite(parsedTotalPrice) || parsedTotalPrice < 0) {
    throw createError('Invalid total price', 400);
  }

  const orderData = {
    userId,
    serviceType,
    totalPrice: parsedTotalPrice,
    status: 'pending',
    orderDateTime: new Date()
  };

  switch (serviceType) {
    case 'notes-printing':
      Object.assign(orderData, buildNotesPrintingData(body));
      break;

    case 'photocopy':
      orderData.printType = printType;
      orderData.quantity = Number(quantity) || 0;
      break;

    case 'lamination':
      orderData.laminationType = laminationType;
      orderData.quantity = Number(quantity) || 0;
      break;

    case 'photo-printing':
      Object.assign(orderData, buildPhotoPrintingData({ photos }));
      break;

    default:
      throw createError('Invalid service type', 400);
  }

  return orderData;
};

const createStudioOrder = async (body, userId) => {
  const orderData = buildOrderDataByServiceType(body, userId);
  const order = new Studio(orderData);
  await order.save();
  return order;
};

const getUserStudioOrders = async (userId) =>
  Studio.find({ userId }).sort({ createdAt: -1 }).limit(50);

const getAllStudioOrders = async () =>
  Studio.find({}).populate('userId', 'name email').sort({ createdAt: -1 }).limit(200);

const getStudioOrderByIdForUser = async (id, userId) =>
  Studio.findOne({ _id: id, userId });

const updateStudioOrderStatus = async (id, status) =>
  Studio.findByIdAndUpdate(id, { status, updatedAt: new Date() }, { new: true });

module.exports = {
  createStudioOrder,
  getUserStudioOrders,
  getAllStudioOrders,
  getStudioOrderByIdForUser,
  updateStudioOrderStatus
};

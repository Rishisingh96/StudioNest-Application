import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface StudioCartPayload {
  serviceType: string;
  printType?: 'bw' | 'color';
  totalPages?: number;
  quantity?: number;
  laminationType?: 'glossy' | 'matte';
  totalPrice: number;
  files?: any[];
  photos?: any[];
  specifications?: Record<string, any>;
}

export interface AlbumCartPayload {
  albumId: string;
  albumName: string;
  images: string[];
  totalImages: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
}

export interface CartItemState {
  productId: string;
  _id?: string;
  itemType?: 'product' | 'studio' | 'album';
  name: string;
  price: number;
  qty: number;
  stock?: number;
  imageUrl?: string;
  detailsText?: string;
  studioPayload?: StudioCartPayload;
  albumPayload?: AlbumCartPayload;
}

export interface CartState {
  cartItems: CartItemState[];
}

const loadCartFromStorage = (): CartItemState[] => {
  try {
    const saved = localStorage.getItem('cartItems');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const initialState: CartState = {
  cartItems: loadCartFromStorage(),
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<CartItemState>) => {
      const item: CartItemState = {
        ...action.payload,
        itemType: action.payload.itemType || 'product',
      };
      const targetId = item.productId || item._id;
      const existIndex = state.cartItems.findIndex(
        (x) => (x.productId || x._id) === targetId
      );

      if (existIndex !== -1) {
        state.cartItems[existIndex] = item;
      } else {
        state.cartItems.push(item);
      }
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },
    removeFromCart: (state, action: PayloadAction<string>) => {
      const targetId = action.payload;
      state.cartItems = state.cartItems.filter(
        (x) => (x.productId || x._id) !== targetId
      );
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    },
    clearCart: (state) => {
      state.cartItems = [];
      localStorage.removeItem('cartItems');
    },
  },
});

export const { addToCart, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;

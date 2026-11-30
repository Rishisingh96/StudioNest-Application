import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CartItemState {
  productId: string;
  _id?: string;
  name: string;
  price: number;
  qty: number;
  stock?: number;
  imageUrl?: string;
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
      const item = action.payload;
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

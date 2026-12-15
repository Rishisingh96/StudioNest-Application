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
  ownerUserId?: string | null;
}

const getActiveUserIdFromStorage = (): string | null => {
  try {
    const raw = localStorage.getItem('userInfo') || localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { _id?: string; id?: string };
    return parsed._id || parsed.id || null;
  } catch {
    return null;
  }
};

export const getCartStorageKey = (userId?: string | null): string =>
  userId ? `cartItems_${userId}` : 'cartItems_guest';

const clearLegacyGlobalCart = (): void => {
  try {
    // Remove pre-isolation global cart key so items from another user never leak
    localStorage.removeItem('cartItems');
  } catch {
    // ignore storage errors in restricted environments
  }
};

const loadCartFromStorage = (userId?: string | null): CartItemState[] => {
  try {
    clearLegacyGlobalCart();
    const resolvedUserId = userId !== undefined ? userId : getActiveUserIdFromStorage();
    const saved = localStorage.getItem(getCartStorageKey(resolvedUserId));
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const persistCartToStorage = (items: CartItemState[], ownerUserId?: string | null): void => {
  try {
    clearLegacyGlobalCart();
    const resolvedUserId =
      ownerUserId !== undefined ? ownerUserId : getActiveUserIdFromStorage();
    localStorage.setItem(getCartStorageKey(resolvedUserId), JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
};

const initialOwnerId = getActiveUserIdFromStorage();

const initialState: CartState = {
  cartItems: loadCartFromStorage(initialOwnerId),
  ownerUserId: initialOwnerId,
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
      persistCartToStorage(state.cartItems, state.ownerUserId);
    },
    removeFromCart: (state, action: PayloadAction<string>) => {
      const targetId = action.payload;
      state.cartItems = state.cartItems.filter(
        (x) => (x.productId || x._id) !== targetId
      );
      persistCartToStorage(state.cartItems, state.ownerUserId);
    },
    clearCart: (state) => {
      state.cartItems = [];
      try {
        clearLegacyGlobalCart();
        const resolvedUserId =
          state.ownerUserId !== undefined
            ? state.ownerUserId
            : getActiveUserIdFromStorage();
        localStorage.removeItem(getCartStorageKey(resolvedUserId));
      } catch {
        // ignore storage errors
      }
    },
    syncCartForUser: (state, action: PayloadAction<string | null>) => {
      const nextUserId = action.payload;
      state.ownerUserId = nextUserId;
      clearLegacyGlobalCart();
      if (!nextUserId) {
        state.cartItems = [];
        try {
          localStorage.removeItem(getCartStorageKey(null));
        } catch {
          // ignore
        }
        return;
      }
      state.cartItems = loadCartFromStorage(nextUserId);
    },
  },
});

export const { addToCart, removeFromCart, clearCart, syncCartForUser } = cartSlice.actions;
export default cartSlice.reducer;

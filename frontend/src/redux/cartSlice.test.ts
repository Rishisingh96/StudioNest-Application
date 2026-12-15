import cartReducer, {
  addToCart,
  removeFromCart,
  clearCart,
  syncCartForUser,
  getCartStorageKey,
  CartItemState,
  CartState,
} from './cartSlice';

describe('Redux cartSlice reducer', () => {
  const initialTestState: CartState = {
    cartItems: [],
  };

  const sampleItem: CartItemState = {
    productId: 'prod-001',
    _id: 'prod-001',
    name: 'Custom Photo Frame',
    price: 499,
    imageUrl: '/sample.jpg',
    stock: 10,
    qty: 1,
  };

  it('should handle initial state', () => {
    const state = cartReducer(undefined, { type: 'unknown' });
    expect(state).toBeDefined();
    expect(Array.isArray(state.cartItems)).toBe(true);
  });

  it('should handle addToCart for a new item', () => {
    const nextState = cartReducer(initialTestState, addToCart(sampleItem));
    expect(nextState.cartItems).toHaveLength(1);
    expect(nextState.cartItems[0].productId).toBe('prod-001');
    expect(nextState.cartItems[0].qty).toBe(1);
  });

  it('should update item when adding an existing item', () => {
    const stateWithItem: CartState = {
      cartItems: [sampleItem],
    };
    const nextState = cartReducer(stateWithItem, addToCart({ ...sampleItem, qty: 3 }));
    expect(nextState.cartItems).toHaveLength(1);
    expect(nextState.cartItems[0].qty).toBe(3);
  });

  it('should handle removeFromCart', () => {
    const stateWithItem: CartState = {
      cartItems: [sampleItem],
    };
    const nextState = cartReducer(stateWithItem, removeFromCart('prod-001'));
    expect(nextState.cartItems).toHaveLength(0);
  });

  it('should handle clearCart', () => {
    const stateWithItems: CartState = {
      cartItems: [sampleItem, { ...sampleItem, productId: 'prod-002', _id: 'prod-002' }],
    };
    const nextState = cartReducer(stateWithItems, clearCart());
    expect(nextState.cartItems).toEqual([]);
  });

  it('isolates cart items per user across login and logout transitions', () => {
    localStorage.clear();

    // User 1 logs in and adds item
    let state = cartReducer(initialTestState, syncCartForUser('user-1'));
    state = cartReducer(state, addToCart(sampleItem));
    expect(state.cartItems).toHaveLength(1);
    expect((localStorage.getItem(getCartStorageKey('user-1')) || '').includes('prod-001')).toBe(true);

    // User 1 logs out -> cart cleared immediately
    state = cartReducer(state, syncCartForUser(null));
    expect(state.cartItems).toEqual([]);

    // User 2 logs in -> does NOT see User 1's cart item
    state = cartReducer(state, syncCartForUser('user-2'));
    expect(state.cartItems).toEqual([]);

    // User 1 logs back in -> sees their own saved cart item
    state = cartReducer(state, syncCartForUser('user-1'));
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].productId).toBe('prod-001');
  });
});

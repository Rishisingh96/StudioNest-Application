import cartReducer, { addToCart, removeFromCart, clearCart, CartState } from './redux/cartSlice';

describe('StudioNest Unified Cart Slice (Shop + Studio + Albums)', () => {
  const emptyState: CartState = { cartItems: [] };

  test('adds shop product, studio service, and album items to cart cleanly', () => {
    let state = cartReducer(
      emptyState,
      addToCart({
        productId: 'prod-1',
        name: 'DSLR Camera',
        price: 1200,
        qty: 1,
      })
    );
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].itemType).toBe('product');

    state = cartReducer(
      state,
      addToCart({
        productId: 'studio-notes-1',
        itemType: 'studio',
        name: 'Notes Printing (BW)',
        price: 50,
        qty: 1,
        studioPayload: {
          serviceType: 'notes-printing',
          printType: 'bw',
          totalPages: 50,
          totalPrice: 50,
        },
      })
    );
    expect(state.cartItems).toHaveLength(2);
    expect(state.cartItems[1].itemType).toBe('studio');

    state = cartReducer(
      state,
      addToCart({
        productId: 'album-karizma-1',
        itemType: 'album',
        name: 'Karizma Album',
        price: 500,
        qty: 1,
        albumPayload: {
          albumId: 'Karizma',
          albumName: 'Karizma Album',
          images: ['img1.jpg'],
          totalImages: 1,
          sheets: 5,
          pricePerSheet: 100,
          totalPrice: 500,
        },
      })
    );
    expect(state.cartItems).toHaveLength(3);
    expect(state.cartItems[2].itemType).toBe('album');
  });

  test('removes individual cart items and clears cart', () => {
    let state = cartReducer(
      emptyState,
      addToCart({ productId: 'p1', name: 'Item 1', price: 100, qty: 1 })
    );
    state = cartReducer(
      state,
      addToCart({ productId: 'studio-1', itemType: 'studio', name: 'Mug', price: 249, qty: 1 })
    );

    state = cartReducer(state, removeFromCart('p1'));
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].productId).toBe('studio-1');

    state = cartReducer(state, clearCart());
    expect(state.cartItems).toHaveLength(0);
  });
});

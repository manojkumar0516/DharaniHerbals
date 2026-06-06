  import { create } from 'zustand';
import { apiClient } from '../api/client';
import { useAuthStore } from './useAuthStore'; // We need user info

export interface Product {
  id: string | number;
  name: string;
  price: number | string;
  image: string;
  category?: string | number;
  brand?: string;
  description?: string;
}

export interface CartItem {
  id: number; // The cart item PK
  user?: number;
  user_id?: number | string;
  product?: Product | any; // Fallback if nested
  product_id?: number | string;
  product_name?: string;
  product_image?: string;
  price?: number | string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  isLoading: boolean;
  fetchCart: (userId: number | string) => Promise<void>;
  addToCart: (product: Product | any, userId: number | string) => Promise<void>;
  removeFromCart: (cartItemId: number) => Promise<void>;
  increaseQuantity: (cartItem: CartItem) => Promise<void>;
  decreaseQuantity: (cartItem: CartItem) => Promise<void>;
  clearCart: (userId: number | string) => Promise<void>;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isLoading: false,

  fetchCart: async (userId) => {
    if (!userId) {
      set({ items: [], isLoading: false });
      return;
    }
    set({ isLoading: true });
    try {
      const response = await apiClient(`/cart/?user_id=${userId}`);
      // Extract from response.cart based on backend format
      const items = response?.cart || response?.data || (Array.isArray(response) ? response : []);
      set({ items, isLoading: false });
    } catch (error) {
      console.error("Error fetching cart", error);
      set({ isLoading: false });
    }
  },

  addToCart: async (product, userId) => {
    set({ isLoading: true });
    try {
      // Check if item already exists in local state to update instead of add
      const existingItem = get().items.find(
        (item) => item.product_id === product.id || item.product?.id === product.id
      );

      if (existingItem) {
        await get().increaseQuantity(existingItem);
      } else {
        await apiClient('/cart/', {
          method: 'POST',
          body: JSON.stringify({
            product_id: product.id,
            quantity: 1,
            user_id: userId
          }),
        });
        await get().fetchCart(userId); // Re-fetch to get the proper PK
      }
    } catch (error) {
      console.error("Error adding to cart", error);
      set({ isLoading: false });
    }
  },

  removeFromCart: async (cartItemId) => {
    set({ isLoading: true });
    try {
      await apiClient(`/cart/${cartItemId}/`, { method: 'DELETE' });
      set((state) => ({
        items: state.items.filter((item) => item.id !== cartItemId),
        isLoading: false
      }));
    } catch (error) {
      console.error("Error removing from cart", error);
      set({ isLoading: false });
    }
  },

  increaseQuantity: async (cartItem) => {
    set({ isLoading: true });
    try {
      const newQuantity = cartItem.quantity + 1;
      const userId = useAuthStore.getState().user?.id;
      
      await apiClient(`/cart/${cartItem.id}/`, {
        method: 'PUT',
        body: JSON.stringify({ 
          product_id: cartItem.product_id || cartItem.product?.id,
          quantity: newQuantity,
          user_id: userId
        }),
      });
      set((state) => ({
        items: state.items.map((item) =>
          item.id === cartItem.id ? { ...item, quantity: newQuantity } : item
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error("Error increasing quantity", error);
      set({ isLoading: false });
    }
  },

  decreaseQuantity: async (cartItem) => {
    if (cartItem.quantity <= 1) {
      await get().removeFromCart(cartItem.id);
      return;
    }
    
    set({ isLoading: true });
    try {
      const newQuantity = cartItem.quantity - 1;
      const userId = useAuthStore.getState().user?.id;
      
      await apiClient(`/cart/${cartItem.id}/`, {
        method: 'PUT',
        body: JSON.stringify({ 
          product_id: cartItem.product_id || cartItem.product?.id,
          quantity: newQuantity,
          user_id: userId
        }),
      });
      set((state) => ({
        items: state.items.map((item) =>
          item.id === cartItem.id ? { ...item, quantity: newQuantity } : item
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error("Error decreasing quantity", error);
      set({ isLoading: false });
    }
  },

  clearCart: async (userId) => {
    set({ isLoading: true });
    try {
      await apiClient(`/cart/clear/${userId}/`, { method: 'DELETE' });
      set({ items: [], isLoading: false });
    } catch (error) {
      console.error("Error clearing cart", error);
      set({ isLoading: false });
    }
  },

  getTotalPrice: () => {
    return get().items.reduce((total, item) => {
      // Handle cases where product is nested object, or the price is flat on the item
      const rawPrice = item.price || item.product?.price;
      const price = rawPrice ? parseFloat(rawPrice) : 0;
      return total + (price * item.quantity);
    }, 0);
  },
}));

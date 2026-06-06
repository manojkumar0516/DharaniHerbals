import { create } from 'zustand';
import { apiClient } from '../api/client';

const BASE_URL = 'https://ungreased-repulsive-consuming.ngrok-free.dev';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: string;
  description: string;
  category: string;
  image: string;
  stock?: number;
  category_name?: string;
}

interface Category {
  id: string;
  name: string;
  image: string;
  color?: string;
}

interface ProductState {
  products: Product[];
  categories: Category[];
  isLoading: boolean;
  error: string | null;
  fetchData: () => Promise<void>;
  addProduct: (data: { name: string; category: number; price: string; description: string; stock: number; imageFile?: any }) => Promise<void>;
  addCategory: (data: { name: string; imageFile?: any }) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  updateProduct: (id: string, formData: FormData) => Promise<void>;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  categories: [],
  isLoading: false,
  error: null,

  fetchData: async () => {
    set({ isLoading: true, error: null });
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        apiClient('/products/'),
        apiClient('/categories/')
      ]);

      set({
        products: productsRes || [],
        categories: categoriesRes || [],
        isLoading: false,
      });
    } catch (error: any) {
      console.error("Error fetching data", error);
      set({ error: error.message, isLoading: false });
    }
  },

  addProduct: async ({ name, category, price, description, stock, imageFile }) => {
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('category', String(category));
      formData.append('price', String(price));
      formData.append('description', description || '');
      formData.append('stock', String(stock ?? 0));
      if (imageFile?.uri) {
        formData.append('image', {
          uri: imageFile.uri,
          type: imageFile.type || 'image/jpeg',
          name: imageFile.fileName || 'product.jpg',
        } as any);
      }
      const { useAuthStore } = await import('../store/useAuthStore');
      const token = useAuthStore.getState().token;
      const response = await fetch(`${BASE_URL}/api/productedit/`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const text = await response.text();
      if (!response.ok) throw new Error(text);
      const newProduct = JSON.parse(text);
      set((state) => ({ products: [...state.products, newProduct] }));
    } catch (error: any) {
      console.error('Failed to add product', error);
      throw error;
    }
  },

  addCategory: async ({ name, imageFile }) => {
    try {
      const formData = new FormData();
      formData.append('name', name);
      if (imageFile?.uri) {
        formData.append('image', {
          uri: imageFile.uri,
          type: imageFile.type || 'image/jpeg',
          name: imageFile.fileName || 'category.jpg',
        } as any);
      }
      const { useAuthStore } = await import('../store/useAuthStore');
      const token = useAuthStore.getState().token;
      const response = await fetch(`${BASE_URL}/api/categories/`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      const text = await response.text();
      if (!response.ok) throw new Error(text);
      const newCategory = JSON.parse(text);
      set((state) => ({ categories: [...state.categories, newCategory] }));
    } catch (error: any) {
      console.error('Failed to add category', error);
      throw error;
    }
  },

  deleteProduct: async (id: string) => {
    try {
      await apiClient(`/products/${id}/`, { method: 'DELETE' });
      set((state) => ({ products: state.products.filter((p) => String(p.id) !== String(id)) }));
    } catch (error: any) {
      console.error('Failed to delete product', error);
      throw error;
    }
  },

  updateProduct: async (id: string, formData: FormData) => {
    set({ isLoading: true, error: null });
    try {
      const { useAuthStore } = await import('../store/useAuthStore');
      const token = useAuthStore.getState().token;

      // Using the correct endpoint: /api/productedit/
      const response = await fetch(`${BASE_URL}/api/productedit/`, {
        method: 'POST', // Using POST as per your endpoint
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to update product');
      }

      const updatedProduct = await response.json();
      console.log('Update response:', updatedProduct); // Debug log

      // Refresh all products to get latest data
      await get().fetchData();

      set({ isLoading: false });
    } catch (error: any) {
      console.error('Failed to update product', error);
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
}));
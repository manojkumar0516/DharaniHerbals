import { create } from 'zustand';

const BASE_URL = 'https://ungreased-repulsive-consuming.ngrok-free.dev';

export interface Slider {
  id: string | number;
  image: string;
  overlay_text: string;
}

interface SliderState {
  sliders: Slider[];
  isLoading: boolean;
  error: string | null;
  fetchSliders: () => Promise<void>;
  addSlider: (data: { overlay_text: string; imageFile?: any }) => Promise<void>;
  deleteSlider: (id: string) => Promise<void>;
}

export const useSliderStore = create<SliderState>((set, get) => ({
  sliders: [],
  isLoading: false,
  error: null,

  fetchSliders: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${BASE_URL}/sliders/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch sliders: ${response.status}`);
      }
      
      const data = await response.json();
      set({ sliders: data || [], isLoading: false });
    } catch (error: any) {
      console.error("Error fetching sliders", error);
      set({ error: error.message, isLoading: false });
    }
  },

  addSlider: async ({ overlay_text, imageFile }) => {
    set({ isLoading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('overlay_text', overlay_text || '');
      formData.append('title', overlay_text || ''); // Added for backend compatibility
      
      if (imageFile?.uri) {
        formData.append('image', {
          uri: imageFile.uri,
          type: imageFile.type || 'image/jpeg',
          name: imageFile.name || `slider_${Date.now()}.jpg`,
        } as any);
      }
      
      const response = await fetch(`${BASE_URL}/sliders/`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: formData,
      });
      
      const text = await response.text();
      if (!response.ok) {
        throw new Error(text || 'Failed to add slider');
      }
      
      const newSlider = JSON.parse(text);
      set((state) => ({ 
        sliders: [...state.sliders, newSlider], 
        isLoading: false 
      }));
    } catch (error: any) {
      console.error('Failed to add slider', error);
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteSlider: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${BASE_URL}/sliders/${id}/`, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete slider');
      }
      
      set((state) => ({ 
        sliders: state.sliders.filter((s) => String(s.id) !== String(id)),
        isLoading: false 
      }));
    } catch (error: any) {
      console.error('Failed to delete slider', error);
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
}));
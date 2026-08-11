import { create } from 'zustand';

const SIZES = {
  phone: { maxWidth: 430, label: 'Телефон' },
  tablet: { maxWidth: 768, label: 'Планшет' },
  desktop: { maxWidth: 1600, label: 'ПК' },
  full: { maxWidth: 9999, label: 'На весь экран' },
};

export const useUiStore = create((set, get) => ({
  device: localStorage.getItem('tb_device') || 'phone',
  sizes: SIZES,
  setDevice: (device) => {
    localStorage.setItem('tb_device', device);
    set({ device });
  },
  maxWidth: () => SIZES[get().device]?.maxWidth || 430,
}));

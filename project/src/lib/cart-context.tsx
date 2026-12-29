import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import type { Product } from '@/types/marketplace';

export interface CartItem {
  product: Product;
  productId: string;
  name: string;
  imageUrl: string;
  pricePi: number;
  stock: number;
  quantity: number;
}

export interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  totalPi: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: Product) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      if (product.stock < 1) return prev;
      return [
        ...prev,
        {
          product,
          productId: product.id,
          name: product.name,
          imageUrl: product.image_url,
          pricePi: product.price_pi,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(Math.max(quantity, 0), item.stock) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalPi = items.reduce((sum, item) => sum + item.pricePi * item.quantity, 0);
    return {
      items,
      itemCount,
      totalPi,
      isOpen,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      clearCart,
    };
  }, [items, isOpen, openCart, closeCart, addItem, setQuantity, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

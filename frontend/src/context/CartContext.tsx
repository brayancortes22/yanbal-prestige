import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Product, CartItem } from '../types';

export type CartOrderMode = 'tienda' | 'catalogo';

interface CartContextType {
  cart: CartItem[];
  isOpen: boolean;
  orderMode: CartOrderMode;
  setOrderMode: (mode: CartOrderMode) => void;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, variantNote?: string) => void;
  updateVariantNote: (productId: string, variantNote: string) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  generateWhatsAppLink: () => string;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('yanbal_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [orderMode, setOrderModeState] = useState<CartOrderMode>(() => {
    const saved = localStorage.getItem('zorvela_order_mode');
    return saved === 'catalogo' ? 'catalogo' : 'tienda';
  });
  const [isOpen, setIsOpen] = useState(false);

  const setOrderMode = (mode: CartOrderMode) => {
    setOrderModeState(mode);
    localStorage.setItem('zorvela_order_mode', mode);
  };

  useEffect(() => {
    localStorage.setItem('yanbal_cart', JSON.stringify(cart));
  }, [cart]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const addToCart = (product: Product, variantNote?: string) => {
    const cleanVariant = variantNote?.trim() || undefined;
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1, variantNote: cleanVariant ?? item.variantNote }
            : item
        );
      }
      return [...prev, { product, quantity: 1, variantNote: cleanVariant }];
    });
    setIsOpen(true);
  };

  const updateVariantNote = (productId: string, variantNote: string) => {
    const cleanVariant = variantNote.trim() || undefined;
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, variantNote: cleanVariant } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item => (item.product.id === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  const generateWhatsAppLink = () => {
    const phone = '573000000000';
    const modeLabel = orderMode === 'catalogo' ? 'Pedido desde el Catálogo C12' : 'Pedido desde Tienda';
    let message = `¡Hola! Deseo realizar un *${modeLabel}* en ZORVELA:\n\n`;
    cart.forEach(item => {
      const variantSuffix = item.variantNote ? ` [${item.variantNote}]` : '';
      message += `• ${item.quantity}x ${item.product.name}${variantSuffix} (Cód. ${item.product.code}) — $${(item.product.price * item.quantity).toLocaleString('es-CO')} COP\n`;
    });
    message += `\n*Total a Pagar:* $${totalPrice.toLocaleString('es-CO')} COP\n`;
    message += '¿Me confirmas disponibilidad y tiempo de entrega? ¡Gracias!';
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isOpen,
        orderMode,
        setOrderMode,
        openCart,
        closeCart,
        addToCart,
        updateVariantNote,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        generateWhatsAppLink
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};

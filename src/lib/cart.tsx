import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cartCount, cartKey, cartTotal, clampQuantity, type CartItem } from "./order";

const STORAGE_KEY = "zmf-cart-v1";

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  ready: boolean;
  /** Adds quantity for a size, capped at the stock given. Returns the quantity now in the cart. */
  addItem: (item: CartItem, stock: number) => number;
  setQuantity: (productId: string, size: string, quantity: number) => void;
  removeItem: (productId: string, size: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const itemsRef = useRef<CartItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore unreadable cart
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const addItem = useCallback((item: CartItem, stock: number) => {
    const prev = itemsRef.current;
    const key = cartKey(item.productId, item.size);
    const existing = prev.find((i) => cartKey(i.productId, i.size) === key);
    const result = clampQuantity((existing?.quantity ?? 0) + item.quantity, stock);
    if (result === 0) return 0;
    const next = existing
      ? prev.map((i) => (cartKey(i.productId, i.size) === key ? { ...i, quantity: result } : i))
      : [...prev, { ...item, quantity: result }];
    itemsRef.current = next;
    setItems(next);
    return result;
  }, []);

  const setQuantity = useCallback((productId: string, size: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.size === size ? { ...i, quantity: Math.max(1, Math.floor(quantity)) } : i,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: string, size: string) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, count: cartCount(items), total: cartTotal(items), ready, addItem, setQuantity, removeItem, clear }),
    [items, ready, addItem, setQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

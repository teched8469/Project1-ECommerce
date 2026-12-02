import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const empty = { items: [], itemCount: 0, subtotal: 0, total: 0 };
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

// The cart lives in the database (tied to the customer), so it survives refreshes and new sessions.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(empty);
  const [loading, setLoading] = useState(false);
  const isCustomer = user?.role === 'CUSTOMER';

  const refresh = useCallback(async () => {
    if (!isCustomer) return setCart(empty);
    setLoading(true);
    try { setCart((await api.get('/me/cart')).data); } catch { /* ignore */ } finally { setLoading(false); }
  }, [isCustomer]);
  useEffect(() => { refresh(); }, [refresh]);

  const run = async (req) => { const r = await req; setCart(r.data); return r.data; };
  const value = {
    cart, loading, refresh,
    add: (productId, quantity = 1) => run(api.post('/me/cart/items', { productId, quantity })),
    setQuantity: (productId, quantity) => run(api.put(`/me/cart/items/${productId}`, { quantity })),
    remove: (productId) => run(api.delete(`/me/cart/items/${productId}`)),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

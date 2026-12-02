import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errMsg } from '../services/api.js';

// Visitors are sent to the login page instead of adding to the cart.
export default function useAddToCart() {
  const { user } = useAuth();
  const { add } = useCart();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  return async (product, quantity = 1) => {
    if (!user) {
      toast.info('Please log in or register to add items to your cart.');
      nav('/login', { state: { from: loc.pathname + loc.search } });
      return false;
    }
    if (user.role !== 'CUSTOMER') { toast.error('Admin accounts cannot place orders. Use a customer account.'); return false; }
    try { await add(product.id, quantity); toast.success(`${product.name} added to your cart`); return true; }
    catch (e) { toast.error(errMsg(e)); return false; }
  };
}

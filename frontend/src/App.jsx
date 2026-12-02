import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import AccountLayout from './layouts/AccountLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { Loader } from './components/ui.jsx';

// lazy(): each page is only downloaded when first visited (faster first load).
const pages = import.meta.glob('./pages/**/*.jsx');
const p = (name) => lazy(pages[`./pages/${name}.jsx`]);
const Home = p('Home'), Shop = p('Shop'), ProductDetails = p('ProductDetails'), Categories = p('Categories');
const About = p('About'), Contact = p('Contact'), Policy = p('Policy'), NotFound = p('NotFound');
const Login = p('Login'), Register = p('Register'), ForgotPassword = p('ForgotPassword'), ResetPassword = p('ResetPassword');
const Cart = p('Cart'), Checkout = p('Checkout'), OrderConfirmation = p('OrderConfirmation');
const Dashboard = p('account/Dashboard'), Profile = p('account/Profile'), Orders = p('account/Orders'), OrderDetails = p('account/OrderDetails');
const Addresses = p('account/Addresses'), AccountSettings = p('account/AccountSettings');
const AdminLogin = p('admin/AdminLogin'), AdminDashboard = p('admin/AdminDashboard');
const AdminProducts = p('admin/AdminProducts'), ProductForm = p('admin/ProductForm');
const AdminCategories = p('admin/AdminCategories'), CategoryForm = p('admin/CategoryForm');
const AdminCustomers = p('admin/AdminCustomers'), CustomerDetails = p('admin/CustomerDetails');
const AdminOrders = p('admin/AdminOrders'), AdminOrderDetails = p('admin/AdminOrderDetails'), SiteSettings = p('admin/SiteSettings');

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<ProductDetails />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/categories/:slug" element={<Shop />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/policy/:type" element={<Policy />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route element={<ProtectedRoute role="CUSTOMER" />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-confirmation/:id" element={<OrderConfirmation />} />
            <Route path="/account" element={<AccountLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<OrderDetails />} />
              <Route path="addresses" element={<Addresses />} />
              <Route path="settings" element={<AccountSettings />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route element={<ProtectedRoute role="ADMIN" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="categories/new" element={<CategoryForm />} />
            <Route path="categories/:id/edit" element={<CategoryForm />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="customers/:id" element={<CustomerDetails />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetails />} />
            <Route path="settings" element={<SiteSettings />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

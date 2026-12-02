'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  Plus,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  LogOut,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle,
  X,
  Truck,
  KeyRound,
  Tags,
  UserCog,
  ChevronDown,
  User,
  Search,
  LayoutDashboard,
  AlertTriangle,
  Filter,
  UserPlus,
  Menu,
} from 'lucide-react';
import ImageDropzone from '../../components/ImageDropzone';
import EditProfileModal from '../../components/EditProfileModal';
import {
  ALL_USA_SHIPPING_METHODS,
  parseProductShippingMethods,
  parseProductStructuredShipping,
  resolveShippingMethod,
} from '../../lib/shipping';
import { formatShippingAddress } from '../../lib/orderUtils';

const SHIPPING_METHOD_PRESETS = [
  { name: 'Express Shipping', time: '7-14 business days', cost: 48.69 },
  { name: 'Free Shipping', time: '14-21 business days', cost: 0.00 },
  { name: 'Standard Shipping', time: '3-5 business days', cost: 9.99 },
  { name: 'Priority Shipping', time: '2-3 business days', cost: 14.99 },
  { name: 'USPS Ground Advantage', time: '3-5 business days', cost: 4.99 },
  { name: 'USPS Priority Mail', time: '2-3 business days', cost: 8.99 },
  { name: 'USPS Priority Mail Express', time: '1-2 business days', cost: 28.99 },
  { name: 'FedEx Ground', time: '1-5 business days', cost: 11.99 },
  { name: 'FedEx 2Day Express', time: '2 business days', cost: 13.99 },
  { name: 'FedEx Standard Overnight', time: '1 business day', cost: 29.99 },
  { name: 'UPS Ground', time: '1-5 business days', cost: 11.99 },
  { name: 'UPS 2nd Day Air', time: '2 business days', cost: 15.99 },
  { name: 'UPS Next Day Air', time: '1 business day', cost: 22.99 },
  { name: 'Economy Shipping', time: '5-8 business days', cost: 4.99 },
  { name: 'Free Standard USA Delivery', time: '5-7 business days', cost: 0.00 },
  { name: 'DHL Express USA', time: '2-4 business days', cost: 24.99 },
  { name: 'Local Courier / Store Pickup', time: 'Same day dispatch', cost: 0.00 },
];

const PRESET_DELIVERY_TIME_LIST = [
  '1 business day',
  '1-2 business days',
  '2-3 business days',
  '2-4 business days',
  '3-5 business days',
  '5-7 business days',
  '7-14 business days',
  '14-21 business days',
  'Next business day',
  'Same day dispatch',
];

export default function AdminPage() {
  const [adminToken, setAdminToken] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'products' | 'categories' | 'orders'
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
  const [adminMobileMenuOpen, setAdminMobileMenuOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Product Search and Filter State
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');

  // Customer Order Search and Filter State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  // Category Search State
  const [categorySearch, setCategorySearch] = useState('');

  // Admin Login State
  const [loginEmail, setLoginEmail] = useState('admin@teddyandtales.com');
  const [loginPassword, setLoginPassword] = useState('admin123');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin Auth & Signup State
  const [adminAuthMode, setAdminAuthMode] = useState('login'); // 'login' | 'signup'
  const [signupFirstName, setSignupFirstName] = useState('');
  const [signupLastName, setSignupLastName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupError, setSignupError] = useState('');

  // Dashboard Data State
  const [metrics, setMetrics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState({ text: '', type: '' });

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  // Add/Edit Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formName, setFormName] = useState('');
  const [formCategories, setFormCategories] = useState([]);
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('20');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formHasOffer, setFormHasOffer] = useState(false);
  const [formOfferType, setFormOfferType] = useState('BUY_X_GET_Y'); // 'BUY_X_GET_Y' | 'SINGLE'
  const [formOfferName, setFormOfferName] = useState('');
  const [formOfferDiscount, setFormOfferDiscount] = useState('15');
  const [formOfferMinQty, setFormOfferMinQty] = useState('2');
  const [formShippingMethods, setFormShippingMethods] = useState([
    { id: '1', name: 'Express Shipping', deliveryTime: '7-14 business days', cost: 48.69 },
    { id: '2', name: 'Free Shipping', deliveryTime: '14-21 business days', cost: 0 },
  ]);
  const [formHandlingTimeChoice, setFormHandlingTimeChoice] = useState('5 business days');
  const [formReturnPolicy, setFormReturnPolicy] = useState('30-Day Return Window. Buyer pays return shipping. Items must be unopened.');
  const [savingProduct, setSavingProduct] = useState(false);

  // Tracking Modal State
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [trackingModalOrder, setTrackingModalOrder] = useState(null);
  const [trackingPendingStatus, setTrackingPendingStatus] = useState('Shipped');
  const [trackingCarrier, setTrackingCarrier] = useState('USPS');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [savingTracking, setSavingTracking] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isCategoryModalOpen) {
          setIsCategoryModalOpen(false);
        } else if (isProductModalOpen) {
          setIsProductModalOpen(false);
        } else if (isTrackingModalOpen) {
          setIsTrackingModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCategoryModalOpen, isProductModalOpen, isTrackingModalOpen]);

  // Load existing admin session on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('teddy_admin_token');
      const storedUser = localStorage.getItem('teddy_admin_user');
      if (storedToken && storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed.role === 'Admin') {
          setAdminToken(storedToken);
          setAdminUser(parsed);
        }
      }
      const storedCustomShipping = localStorage.getItem('teddy_custom_shipping_methods');
      if (storedCustomShipping) {
        try {
          const parsedCustom = JSON.parse(storedCustomShipping);
          if (Array.isArray(parsedCustom)) {
            setCustomShippingMethods(parsedCustom);
          }
        } catch (err) { }
      }
    } catch (e) {
      // LocalStorage error fallback
      console.error('Error loading admin session:', e);
    }
  }, []);

  // Fetch admin dashboard data when authenticated (supports background auto-refresh)
  const loadAdminData = async (isBackground = false) => {
    if (!adminToken) return;
    if (!isBackground) setLoadingData(true);
    try {
      const [prodRes, ordRes, catRes, metricRes] = await Promise.allSettled([
        api.getProducts({ pageSize: 100 }),
        api.getOrders(adminToken),
        api.getCategories(),
        api.getAdminDashboard(adminToken),
      ]);

      if (prodRes.status === 'fulfilled') {
        const list = prodRes.value.items || prodRes.value || [];
        setProducts(list);
      }
      if (ordRes.status === 'fulfilled') {
        setOrders(ordRes.value || []);
      }
      if (catRes.status === 'fulfilled') {
        setCategories(catRes.value || []);
      }
      if (metricRes.status === 'fulfilled') {
        setMetrics(metricRes.value);
      }
    } catch (e) {
      console.error('Error loading admin data:', e);
    } finally {
      if (!isBackground) setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!adminToken) return;
    loadAdminData();

    // Auto-refresh admin data periodically every 15 seconds
    const interval = setInterval(() => {
      loadAdminData(true);
    }, 15000);

    // Refresh immediately when window/tab is focused
    const handleFocus = () => {
      loadAdminData(true);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [adminToken]);

  const notify = (text, type = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage({ text: '', type: '' }), 4000);
  };

  // =========================================================================
  // DEDICATED ADMIN LOGIN HANDLER
  // Strict rule: ONLY Admin accounts can login here!
  // =========================================================================
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await api.login(loginEmail.trim().toLowerCase(), loginPassword);

      if (res?.user?.role !== 'Admin') {
        setLoginError('🚫 Access Denied: Only store administrators can access this portal. If you are a customer, please log in through the main storefront.');
        setLoginLoading(false);
        return;
      }

      localStorage.setItem('teddy_admin_token', res.token);
      localStorage.setItem('teddy_admin_user', JSON.stringify(res.user));
      setAdminToken(res.token);
      setAdminUser(res.user);
    } catch (err) {
      setLoginError(err.message || 'Invalid administrator email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminSignup = async (e) => {
    e.preventDefault();
    setSignupError('');
    setSignupLoading(true);

    try {
      if (signupPassword.length < 6) {
        setSignupError('Password must be at least 6 characters long.');
        setSignupLoading(false);
        return;
      }

      const payload = {
        firstName: signupFirstName.trim(),
        lastName: signupLastName.trim(),
        email: signupEmail.trim().toLowerCase(),
        password: signupPassword,
        phoneNumber: signupPhone.trim() || null,
        role: 'Admin',
      };

      const res = await api.register(payload);

      if (res?.user && res?.token) {
        localStorage.setItem('teddy_admin_token', res.token);
        localStorage.setItem('teddy_admin_user', JSON.stringify(res.user));
        setAdminToken(res.token);
        setAdminUser(res.user);
        notify(`🎉 Welcome Administrator ${res.user.firstName}! Your admin account is active.`, 'success');
      } else {
        // Fallback: automatically attempt login with the new credentials
        const loginRes = await api.login(signupEmail.trim().toLowerCase(), signupPassword);
        localStorage.setItem('teddy_admin_token', loginRes.token);
        localStorage.setItem('teddy_admin_user', JSON.stringify(loginRes.user));
        setAdminToken(loginRes.token);
        setAdminUser(loginRes.user);
        notify(`🎉 Welcome Administrator ${loginRes.user.firstName}! Your admin account is active.`, 'success');
      }
    } catch (err) {
      setSignupError(err.message || 'Failed to create administrator account. Please check your details.');
    } finally {
      setSignupLoading(false);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('teddy_admin_token');
    localStorage.removeItem('teddy_admin_user');
    setAdminToken(null);
    setAdminUser(null);
  };

  // Open modal to add or edit product
  const handleOpenProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormName(product.name || '');
      const cats = (product.categoryName || '')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      setFormCategories(cats.length > 0 ? cats : [categories[0]?.name || 'Plush Toys']);
      setFormPrice(product.price ? String(product.price) : '');
      setFormStock(product.stockQuantity !== undefined ? String(product.stockQuantity) : '20');
      setFormImageUrl(product.imageUrl || '');
      setFormDesc(product.description || '');
      setFormHasOffer(Boolean(product.hasOffer));
      setFormOfferType(product.offerType || 'BUY_X_GET_Y');
      setFormOfferName(product.offerName || '');
      setFormOfferDiscount(product.offerDiscountPercent !== undefined && product.offerDiscountPercent !== null ? String(product.offerDiscountPercent) : '15');
      setFormOfferMinQty(product.offerMinQuantity !== undefined && product.offerMinQuantity !== null ? String(product.offerMinQuantity) : '2');
      const structuredMethods = parseProductStructuredShipping(product.shippingOptions, product.shippingMethod);
      setFormShippingMethods(structuredMethods);
      setFormHandlingTimeChoice(product.handlingTime || '5 business days');
      setFormReturnPolicy(product.returnPolicy || '30-Day Return Window. Buyer pays return shipping. Items must be unopened.');
    } else {
      setEditingProduct(null);
      setFormName('');
      setFormCategories(categories[0]?.name ? [categories[0].name] : ['Plush Toys']);
      setFormPrice('');
      setFormStock('20');
      setFormImageUrl('');
      setFormDesc('');
      setFormHasOffer(false);
      setFormOfferType('BUY_X_GET_Y');
      setFormOfferName('');
      setFormOfferDiscount('15');
      setFormOfferMinQty('2');
      setFormShippingMethods([
        { id: '1', name: 'Express Shipping', deliveryTime: '7-14 business days', cost: 48.69 },
        { id: '2', name: 'Free Shipping', deliveryTime: '14-21 business days', cost: 0 },
      ]);
      setFormHandlingTimeChoice('5 business days');
      setFormReturnPolicy('30-Day Return Window. Buyer pays return shipping. Items must be unopened.');
    }
    setIsProductModalOpen(true);
  };

  // Add Shipping Method Row
  const handleAddShippingMethodRow = () => {
    setFormShippingMethods((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: 'USPS Ground Advantage',
        deliveryTime: '3-5 business days',
        cost: 4.99,
        isCustomName: false,
        isCustomTime: false,
      },
    ]);
  };

  // Update Shipping Method Row Field
  const handleUpdateShippingMethodRow = (index, field, value) => {
    setFormShippingMethods((prev) => {
      const updated = [...prev];
      const current = { ...updated[index], [field]: value };
      if (field === 'name' && value && typeof value === 'string' && value.toLowerCase().includes('free')) {
        current.cost = 0;
      }
      updated[index] = current;
      return updated;
    });
  };

  // Remove Shipping Method Row
  const handleRemoveShippingMethodRow = (index) => {
    if (formShippingMethods.length <= 1) {
      notify('At least one shipping method must be configured for the product.', 'error');
      return;
    }
    setFormShippingMethods((prev) => prev.filter((_, i) => i !== index));
  };

  // Save product (Create or Update)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!formName.trim() || !formPrice) return;

    if (formShippingMethods.length === 0) {
      notify('Please configure at least one shipping method.', 'error');
      return;
    }

    setSavingProduct(true);
    try {
      const primaryMethod = formShippingMethods[0] || { name: 'Standard Shipping', deliveryTime: '3-5 business days', cost: 0 };
      const primaryCost = parseFloat(primaryMethod.cost) || 0;
      const primaryMethodStr = `${primaryMethod.name} (${primaryMethod.deliveryTime}) - ${primaryCost === 0 ? 'FREE' : `$${primaryCost.toFixed(2)}`}`;

      const categoriesToSave = formCategories.length > 0 ? formCategories : (categories[0]?.name ? [categories[0].name] : ['General']);

      const payload = {
        name: formName.trim(),
        categoryName: categoriesToSave.join(', '),
        price: parseFloat(formPrice),
        stockQuantity: parseInt(formStock, 10) || 0,
        imageUrl: formImageUrl.trim() || null,
        description: formDesc.trim() || null,
        shippingMethod: primaryMethodStr,
        shippingOptions: JSON.stringify(formShippingMethods),
        shippingCost: primaryCost,
        isFreeShipping: primaryCost === 0,
        estimatedDeliveryTime: primaryMethod.deliveryTime,
        handlingTime: formHandlingTimeChoice,
        returnPolicy: formReturnPolicy,
        hasOffer: Boolean(formHasOffer),
        offerType: formHasOffer ? formOfferType : null,
        offerName: formHasOffer && formOfferType === 'SINGLE' ? (formOfferName.trim() || 'Special Offer') : null,
        offerDiscountPercent: formHasOffer ? (parseFloat(formOfferDiscount) || 0) : 0,
        offerMinQuantity: formHasOffer && formOfferType === 'BUY_X_GET_Y' ? (parseInt(formOfferMinQty, 10) || 1) : 1,
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload, adminToken);
        notify(`✅ Updated product "${payload.name}" successfully!`);
      } else {
        await api.createProduct(payload, adminToken);
        notify(`🎉 Created product "${payload.name}" successfully!`);
      }

      setIsProductModalOpen(false);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  // Quick Restock +15 units
  const handleQuickRestock = async (product) => {
    try {
      const newStock = (product.stockQuantity || 0) + 15;
      const payload = {
        name: product.name,
        categoryName: product.categoryName,
        price: product.price,
        stockQuantity: newStock,
        imageUrl: product.imageUrl,
        description: product.description,
      };
      await api.updateProduct(product.id, payload, adminToken);
      notify(`📦 Restocked ${product.name} (+15 units)`);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to restock item.', 'error');
    }
  };

  // Delete product
  const handleDeleteProduct = async (product) => {
    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) return;
    try {
      await api.deleteProduct(product.id, adminToken);
      notify(`🗑️ Deleted "${product.name}".`);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to delete product.', 'error');
    }
  };

  // Open Category Modal for Add
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setNewCategoryName('');
    setIsCategoryModalOpen(true);
  };

  // Open Category Modal for Edit
  const handleOpenEditCategory = (cat) => {
    setEditingCategory(cat);
    setNewCategoryName(cat.name || '');
    setIsCategoryModalOpen(true);
  };

  // Save Category (Create or Update)
  const handleSaveCategory = async (e) => {
    if (e) e.preventDefault();
    if (!newCategoryName.trim()) return;

    setSavingCategory(true);
    try {
      if (editingCategory) {
        const updated = await api.updateCategory(
          editingCategory.id,
          { name: newCategoryName.trim() },
          adminToken
        );
        const updatedName = updated?.name || newCategoryName.trim();
        notify(`🏷️ Category updated to "${updatedName}" successfully!`);
      } else {
        const created = await api.createCategory(
          {
            name: newCategoryName.trim(),
          },
          adminToken
        );
        const createdName = created?.name || newCategoryName.trim();
        notify(`🏷️ Category "${createdName}" created successfully!`);
        // Auto-add this category to the product modal if open
        setFormCategories((prev) => (prev.includes(createdName) ? prev : [...prev, createdName]));
      }

      setNewCategoryName('');
      setEditingCategory(null);
      setIsCategoryModalOpen(false);
      await loadAdminData();
    } catch (err) {
      notify(err.message || (editingCategory ? 'Failed to update category.' : 'Failed to create category.'), 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  // Delete Category
  const handleDeleteCategory = async (cat) => {
    const msg = cat.productCount > 0
      ? `Warning: Category "${cat.name}" has ${cat.productCount} associated product(s). Are you sure you want to delete it?`
      : `Are you sure you want to delete category "${cat.name}"?`;
    if (!confirm(msg)) return;

    try {
      await api.deleteCategory(cat.id, adminToken);
      notify(`🗑️ Deleted category "${cat.name}".`);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to delete category.', 'error');
    }
  };

  // Update Order Status
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    // If the status is being set to "Shipped", prompt tracking modal so admin can add tracking number
    if (newStatus === 'Shipped') {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (targetOrder) {
        openTrackingModal(targetOrder, newStatus);
        return;
      }
    }

    try {
      await api.updateOrderStatus(orderId, newStatus, null, adminToken);
      notify(`🚚 Order status updated to "${newStatus}"!`);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to update order status.', 'error');
    }
  };

  const openTrackingModal = (order, pendingStatus = 'Shipped') => {
    setTrackingModalOrder(order);
    setTrackingPendingStatus(pendingStatus);
    setTrackingCarrier(order.shippingCarrier || 'USPS');
    setTrackingNumber(order.trackingNumber || '');
    setTrackingUrl(order.trackingUrl || '');
    setIsTrackingModalOpen(true);
  };

  const handleSaveTracking = async (e) => {
    if (e) e.preventDefault();
    if (!trackingModalOrder) return;

    if (!trackingNumber.trim()) {
      notify('Please enter a tracking number.', 'error');
      return;
    }

    setSavingTracking(true);
    try {
      await api.updateOrderTracking(
        trackingModalOrder.id,
        {
          trackingNumber: trackingNumber.trim(),
          shippingCarrier: trackingCarrier.trim(),
          trackingUrl: trackingUrl.trim() || undefined,
          orderStatus: trackingPendingStatus || 'Shipped',
        },
        adminToken
      );

      notify(`🚚 Order #${trackingModalOrder.id.slice(0, 8).toUpperCase()} updated with tracking #${trackingNumber.trim()}!`);
      setIsTrackingModalOpen(false);
      setTrackingModalOrder(null);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to update tracking info.', 'error');
    } finally {
      setSavingTracking(false);
    }
  };

  const handleShipWithoutTracking = async () => {
    if (!trackingModalOrder) return;
    setSavingTracking(true);
    try {
      await api.updateOrderStatus(trackingModalOrder.id, trackingPendingStatus || 'Shipped', null, adminToken);
      notify(`🚚 Order marked as "${trackingPendingStatus || 'Shipped'}". You can add tracking later.`);
      setIsTrackingModalOpen(false);
      setTrackingModalOrder(null);
      loadAdminData();
    } catch (err) {
      notify(err.message || 'Failed to update order status.', 'error');
    } finally {
      setSavingTracking(false);
    }
  };


  // =========================================================================
  // VIEW 1: DEDICATED ADMIN LOGIN PORTAL
  // =========================================================================
  if (!adminToken) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          color: '#ffffff',
        }}
      >
        <div
          style={{
            background: '#1e293b',
            border: '1.5px solid #334155',
            borderRadius: 'var(--radius-lg)',
            maxWidth: '460px',
            width: '100%',
            padding: '40px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
                position: 'relative',
              }}
            >
              <img
                src="/logo.jpg"
                alt="Teddy and Tales Logo"
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid #38bdf8',
                  boxShadow: '0 8px 24px rgba(56, 189, 248, 0.25)',
                }}
              />
            </div>
            <h1 style={{ fontSize: '1.75rem', color: '#ffffff', marginBottom: '4px' }}>
              Teddy and Tales
            </h1>
            <div style={{ fontSize: '0.88rem', color: '#38bdf8', fontWeight: '700', marginBottom: '8px' }}>
              And Treasure Hunt · Store Admin Portal
            </div>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              {adminAuthMode === 'login'
                ? 'Sign in with your administrator credentials to manage products, restock items, and fulfill orders.'
                : 'Register a new administrator account with full store management and fulfillment privileges.'}
            </p>
          </div>

          {/* ADMIN SIGN IN FORM */}
          <>
            {loginError && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.88rem',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  lineHeight: '1.4',
                }}
              >
                <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{loginError}</span>
              </div>
            )}

            {/* CREDENTIALS HELPER CARD */}
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                marginBottom: '22px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8', fontWeight: '700', fontSize: '0.9rem' }}>
                  <KeyRound size={16} />
                  <span>Default Admin Credentials</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail('admin@teddyandtales.com');
                    setLoginPassword('admin123');
                  }}
                  style={{
                    background: '#38bdf8',
                    color: '#0f172a',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>⚡ Auto-Fill</span>
                </button>
              </div>

              <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: '1.7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8' }}>Email:</span>
                  <code style={{ color: '#ffffff', background: '#0f172a', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                    admin@teddyandtales.com
                  </code>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Password:</span>
                  <code style={{ color: '#ffffff', background: '#0f172a', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                    admin123
                  </code>
                </div>
              </div>
            </div>

            <form onSubmit={handleAdminLogin}>
              <div className="form-group">
                <label className="form-label" style={{ color: '#cbd5e1' }}>
                  Administrator Email
                </label>
                <input
                  type="email"
                  className="form-input"
                  style={{ background: '#0f172a', borderColor: '#334155', color: '#ffffff' }}
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ color: '#cbd5e1' }}>
                  Password
                </label>
                <input
                  type="password"
                  className="form-input"
                  style={{ background: '#0f172a', borderColor: '#334155', color: '#ffffff' }}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn-pill"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '14px',
                  background: '#38bdf8',
                  color: '#0f172a',
                  fontWeight: '700',
                  fontSize: '1rem',
                  marginTop: '10px',
                }}
                disabled={loginLoading}
              >
                {loginLoading ? 'Authenticating Admin...' : 'Sign In as Store Admin 🛡️'}
              </button>
            </form>
          </>

          <div
            style={{
              marginTop: '28px',
              paddingTop: '20px',
              borderTop: '1px solid #334155',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.82rem',
              color: '#94a3b8',
            }}
          >
            <span>Are you a Buyer?</span>
            <Link href="/" style={{ color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>Return to Storefront</span>
              <ExternalLink size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Computed filtered products for admin search
  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.categoryName?.toLowerCase().includes(q);
    const catList = (p.categoryName || '').toLowerCase().split(',').map((s) => s.trim());
    const filterLow = productCategoryFilter.toLowerCase();
    const matchesCategory =
      productCategoryFilter === 'all' ||
      catList.includes(filterLow) ||
      p.categoryName === productCategoryFilter ||
      String(p.categoryId) === String(productCategoryFilter);
    return matchesSearch && matchesCategory;
  });

  // Computed filtered orders for customer search
  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.id?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.customerEmail?.toLowerCase().includes(q) ||
      formatShippingAddress(o.shippingAddress).toLowerCase().includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q) ||
      o.shippingCarrier?.toLowerCase().includes(q) ||
      o.shippingMethod?.toLowerCase().includes(q) ||
      o.orderStatus?.toLowerCase().includes(q);

    const matchesStatus =
      orderStatusFilter === 'ALL' ||
      (o.orderStatus || '').toLowerCase() === orderStatusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Computed filtered categories for category search
  const filteredCategories = categories.filter((c) => {
    const q = categorySearch.trim().toLowerCase();
    return !q || c.name?.toLowerCase().includes(q) || String(c.id).toLowerCase().includes(q);
  });

  // =========================================================================
  // VIEW 2: AUTHENTICATED ADMIN DASHBOARD
  // =========================================================================
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Top Admin Header / Navigation Bar */}
      <header className="admin-header" style={{ position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)' }}>
        <div className="admin-header-inner" style={{ width: '100%', maxWidth: '1680px', margin: '0 auto', padding: '0 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem', fontWeight: '800', color: '#ffffff', textDecoration: 'none' }}>
              <img
                src="/logo.jpg"
                alt="Teddy and Tales Logo"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                <span>Teddy and Tales</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '600', color: '#94a3b8', marginTop: '2px' }}>
                  And Treasure Hunt
                </span>
              </div>
            </Link>
            <span className="admin-badge">Admin</span>
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            className="admin-mobile-hamburger-btn"
            onClick={() => setAdminMobileMenuOpen((prev) => !prev)}
            aria-label={adminMobileMenuOpen ? 'Close admin menu' : 'Open admin menu'}
            aria-expanded={adminMobileMenuOpen}
          >
            {adminMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Navigation Items in Navbar */}
          <div className="admin-nav-tabs" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Overview Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.88rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === 'overview' ? '#38bdf8' : '#1e293b',
                color: activeTab === 'overview' ? '#0f172a' : '#cbd5e1',
                border: activeTab === 'overview' ? '1px solid #38bdf8' : '1px solid #334155',
              }}
            >
              <LayoutDashboard size={16} />
              <span>Overview</span>
            </button>

            {/* Product Inventory Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.88rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === 'products' ? '#38bdf8' : '#1e293b',
                color: activeTab === 'products' ? '#0f172a' : '#cbd5e1',
                border: activeTab === 'products' ? '1px solid #38bdf8' : '1px solid #334155',
              }}
            >
              <Package size={16} />
              <span>Products ({products.length})</span>
            </button>

            {/* Categories Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.88rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === 'categories' ? '#38bdf8' : '#1e293b',
                color: activeTab === 'categories' ? '#0f172a' : '#cbd5e1',
                border: activeTab === 'categories' ? '1px solid #38bdf8' : '1px solid #334155',
              }}
            >
              <Tags size={16} />
              <span>Categories ({categories.length})</span>
            </button>

            {/* Customer Orders Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.88rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === 'orders' ? '#38bdf8' : '#1e293b',
                color: activeTab === 'orders' ? '#0f172a' : '#cbd5e1',
                border: activeTab === 'orders' ? '1px solid #38bdf8' : '1px solid #334155',
              }}
            >
              <ShoppingCart size={16} />
              <span>Orders ({orders.length})</span>
            </button>
          </div>

          {/* Right Utility Controls */}
          <div className="admin-right-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link
              href="/"
              style={{
                background: '#1e293b',
                color: '#cbd5e1',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                textDecoration: 'none',
              }}
            >
              <ExternalLink size={14} />
              <span>Storefront</span>
            </Link>

            {/* Admin User Profile & Sign Out Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                style={{
                  background: '#1e293b',
                  color: '#ffffff',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: '#38bdf8',
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '0.78rem',
                  }}
                >
                  {adminUser?.firstName ? adminUser.firstName[0].toUpperCase() : 'A'}
                </div>
                <span>{adminUser?.firstName ? `${adminUser.firstName} (Admin)` : 'Admin'}</span>
                <ChevronDown size={14} style={{ color: '#94a3b8' }} />
              </button>

              {adminDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '125%',
                    right: 0,
                    background: '#1e293b',
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
                    borderRadius: '12px',
                    padding: '14px',
                    width: '240px',
                    zIndex: 200,
                    border: '1px solid #334155',
                    animation: 'fadeIn 0.15s ease',
                  }}
                >
                  <div style={{ paddingBottom: '10px', borderBottom: '1px solid #334155' }}>
                    <div style={{ fontWeight: '700', color: '#ffffff', fontSize: '0.92rem' }}>
                      {adminUser?.firstName} {adminUser?.lastName}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '2px', wordBreak: 'break-all' }}>
                      {adminUser?.email || 'admin@teddyandtales.com'}
                    </div>
                    <div
                      style={{
                        marginTop: '6px',
                        display: 'inline-block',
                        background: 'rgba(56, 189, 248, 0.15)',
                        color: '#38bdf8',
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                      }}
                    >
                      🛡️ Store Administrator
                    </div>
                  </div>

                  {/* Edit Profile Link */}
                  <Link
                    href="/profile?role=admin"
                    onClick={() => setAdminDropdownOpen(false)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#f1f5f9',
                      padding: '10px 0',
                      fontWeight: '600',
                      fontSize: '0.86rem',
                      textDecoration: 'none',
                      borderBottom: '1px solid #334155',
                    }}
                  >
                    <UserCog size={15} style={{ color: '#38bdf8' }} />
                    <span>Edit Profile</span>
                  </Link>

                  {/* Sign Out Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setAdminDropdownOpen(false);
                      handleAdminLogout();
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#f87171',
                      padding: '10px 0 2px',
                      fontWeight: '600',
                      fontSize: '0.86rem',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Admin Hamburger Menu */}
        {adminMobileMenuOpen && (
          <nav className="admin-mobile-menu" aria-label="Admin Mobile Navigation">
            <button
              type="button"
              className={`admin-mobile-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => { setActiveTab('overview'); setAdminMobileMenuOpen(false); }}
            >
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </button>
            <button
              type="button"
              className={`admin-mobile-nav-item ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => { setActiveTab('products'); setAdminMobileMenuOpen(false); }}
            >
              <Package size={17} />
              <span>Products ({products.length})</span>
            </button>
            <button
              type="button"
              className={`admin-mobile-nav-item ${activeTab === 'categories' ? 'active' : ''}`}
              onClick={() => { setActiveTab('categories'); setAdminMobileMenuOpen(false); }}
            >
              <Tags size={17} />
              <span>Categories ({categories.length})</span>
            </button>
            <button
              type="button"
              className={`admin-mobile-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => { setActiveTab('orders'); setAdminMobileMenuOpen(false); }}
            >
              <ShoppingCart size={17} />
              <span>Orders ({orders.length})</span>
            </button>
            <Link
              href="/"
              className="admin-mobile-nav-item"
              onClick={() => setAdminMobileMenuOpen(false)}
            >
              <ExternalLink size={17} />
              <span>Storefront</span>
            </Link>
            <Link
              href="/profile?role=admin"
              className="admin-mobile-nav-item"
              onClick={() => setAdminMobileMenuOpen(false)}
            >
              <UserCog size={17} style={{ color: '#38bdf8' }} />
              <span>Edit Profile</span>
            </Link>
            <button
              type="button"
              className="admin-mobile-nav-item"
              style={{ color: '#f87171' }}
              onClick={() => { setAdminMobileMenuOpen(false); handleAdminLogout(); }}
            >
              <LogOut size={17} />
              <span>Sign Out</span>
            </button>
          </nav>
        )}
      </header>

      {/* Action Notification Banner */}
      {actionMessage.text && (
        <div
          style={{
            background: actionMessage.type === 'error' ? '#ef4444' : '#10b981',
            color: 'white',
            textAlign: 'center',
            padding: '10px 16px',
            fontWeight: '600',
            fontSize: '0.9rem',
          }}
        >
          {actionMessage.text}
        </div>
      )}

      {/* Admin Content */}
      <main style={{ width: '100%', maxWidth: '1680px', margin: '0 auto', padding: '32px 28px', flex: 1 }}>
        {/* Section Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid var(--border-light)', paddingBottom: '16px', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#1e293b', margin: 0 }}>
              {activeTab === 'overview'
                ? 'Store Analytics & Overview'
                : activeTab === 'products'
                  ? 'Product Inventory'
                  : activeTab === 'categories'
                    ? 'Store Categories'
                    : 'Customer Orders & Fulfillment'}
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              {activeTab === 'overview'
                ? 'Real-time store performance, revenue, pending fulfillments, and catalog health'
                : activeTab === 'products'
                  ? `Managing ${products.length} catalog items across categories`
                  : activeTab === 'categories'
                    ? `Managing ${categories.length} categories organizing your store catalog`
                    : `Managing ${orders.length} total customer orders and fulfillment`}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {activeTab === 'products' && (
              <button
                type="button"
                className="btn-pill"
                onClick={() => handleOpenProductModal(null)}
                style={{
                  background: '#10b981',
                  color: '#ffffff',
                  padding: '9px 18px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: '700',
                  boxShadow: '0 2px 10px rgba(16, 185, 129, 0.25)',
                }}
              >
                <Plus size={16} />
                <span>Add Product</span>
              </button>
            )}
            {activeTab === 'categories' && (
              <button
                type="button"
                className="btn-pill"
                onClick={handleOpenAddCategory}
                style={{
                  background: '#8b5cf6',
                  color: '#ffffff',
                  padding: '9px 18px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: '700',
                  boxShadow: '0 2px 10px rgba(139, 92, 246, 0.25)',
                }}
              >
                <Plus size={16} />
                <span>Add Category</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 0: OVERVIEW (FULL SCREEN COMMAND CENTER) */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* 1. TOP STATS CARDS (5 FULL-WIDTH KPI CARDS) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
              {/* REVENUE */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#10b981' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>STORE REVENUE</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                    ${metrics?.totalSales ? Number(metrics.totalSales).toFixed(2) : orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toFixed(2)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: '600', marginTop: '6px' }}>
                    ✓ Across {orders.length} placed orders
                  </div>
                </div>
              </div>

              {/* TOTAL ORDERS */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#3b82f6' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>TOTAL ORDERS</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShoppingCart size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                    {orders.length}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: '600', marginTop: '6px' }}>
                    📦 {orders.filter((o) => o.orderStatus === 'Delivered').length} completed & delivered
                  </div>
                </div>
              </div>

              {/* PENDING ORDERS */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#f59e0b' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>PENDING ORDERS</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fffbeb', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Truck size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: orders.filter((o) => o.orderStatus === 'Pending').length > 0 ? '#d97706' : '#0f172a', lineHeight: '1.2' }}>
                    {orders.filter((o) => o.orderStatus === 'Pending').length}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: '600', marginTop: '6px' }}>
                    ⚡ Needs dispatch & fulfillment
                  </div>
                </div>
              </div>

              {/* TOTAL CUSTOMERS */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#06b6d4' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>TOTAL CUSTOMERS</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#ecfeff', color: '#06b6d4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                    {metrics?.totalCustomers !== undefined ? metrics.totalCustomers : new Set(orders.map((o) => o.customerEmail || o.customerName).filter(Boolean)).size}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#06b6d4', fontWeight: '600', marginTop: '6px' }}>
                    👥 Registered customer accounts
                  </div>
                </div>
              </div>

              {/* TOTAL PRODUCTS */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#ec4899' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>CATALOG ITEMS</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fdf2f8', color: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Package size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                    {products.length}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600', marginTop: '6px' }}>
                    🏷️ In {categories.length} categories
                  </div>
                </div>
              </div>

              {/* STORE CATEGORIES */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#8b5cf6' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b', letterSpacing: '0.5px' }}>CATEGORIES</span>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#f5f3ff', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Tags size={20} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                    {categories.length}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#8b5cf6', fontWeight: '600', marginTop: '6px' }}>
                    ✨ Active catalog taxonomies
                  </div>
                </div>
              </div>
            </div>



            {/* STOCK & INVENTORY WATCHLIST (FULL WIDTH) */}
            <div
              style={{
                background: '#ffffff',
                padding: '24px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                    ⚠️ Stock & Inventory Watchlist
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                    Products with low or depleted stock requiring restocking
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  View All Products &rarr;
                </button>
              </div>

              {products.filter((p) => Number(p.stockQuantity) <= 10).length === 0 ? (
                <div style={{ color: '#15803d', background: '#f0fdf4', padding: '16px', borderRadius: '10px', fontSize: '0.86rem', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={18} />
                  <span>All products have healthy stock levels (&gt; 10 units in stock).</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {products
                    .filter((p) => Number(p.stockQuantity) <= 10)
                    .slice(0, 5)
                    .map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          background: '#f8fafc',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <img
                            src={p.imageUrl || 'https://images.unsplash.com/photo-1558877385-81a1c7e67d72?auto=format&fit=crop&q=80&w=120'}
                            alt={p.name}
                            style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                              ${Number(p.price).toFixed(2)} · {p.categoryName || 'General'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          <span
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: '800',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              background: Number(p.stockQuantity) === 0 ? '#fee2e2' : '#fef3c7',
                              color: Number(p.stockQuantity) === 0 ? '#dc2626' : '#d97706',
                            }}
                          >
                            {p.stockQuantity} left
                          </span>
                          <button
                            type="button"
                            className="btn-pill"
                            onClick={() => handleQuickRestock(p)}
                            style={{ background: '#ffffff', border: '1px solid #cbd5e1', color: '#334155', padding: '4px 10px', fontSize: '0.76rem', fontWeight: '700' }}
                            title="Add 15 units immediately"
                          >
                            +15 Units
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: PRODUCT INVENTORY TABLE */}
        {activeTab === 'products' && (
          <div>
            {products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📦</div>
                <h3 style={{ marginBottom: '8px', color: '#1e293b' }}>No products found in database</h3>
                <p style={{ color: 'var(--text-muted)', margin: '0 0 16px 0', fontSize: '0.92rem' }}>
                  Your store inventory is empty. Click below to add your first product.
                </p>
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() => handleOpenProductModal(null)}
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    padding: '9px 20px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: '700',
                  }}
                >
                  <Plus size={16} />
                  <span>Add First Product</span>
                </button>
              </div>
            ) : (
              <div>
                {/* Product Search & Filter Toolbar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    marginBottom: '18px',
                    flexWrap: 'wrap',
                    background: '#ffffff',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-light)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '440px' }}>
                    <Search
                      size={18}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Search products by name, description, category..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 36px 9px 38px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.88rem',
                        outline: 'none',
                      }}
                    />
                    {productSearch && (
                      <button
                        type="button"
                        onClick={() => setProductSearch('')}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                        title="Clear search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <select
                      value={productCategoryFilter}
                      onChange={(e) => setProductCategoryFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.86rem',
                        color: '#334155',
                        background: '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="all">All Categories ({products.length})</option>
                      {categories.map((c, idx) => (
                        <option key={c.id || c._id || c.name || idx} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: '600' }}>
                      Showing {filteredProducts.length} of {products.length} products
                    </span>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '50px 20px', background: '#ffffff', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🔍</div>
                    <h4 style={{ color: '#1e293b', marginBottom: '6px' }}>No products matched your search</h4>
                    <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 14px' }}>
                      No items matched &quot;{productSearch}&quot;. Try different keywords or reset filters.
                    </p>
                    <button
                      type="button"
                      className="btn-pill btn-secondary"
                      onClick={() => {
                        setProductSearch('');
                        setProductCategoryFilter('all');
                      }}
                    >
                      Reset Search Filters
                    </button>
                  </div>
                ) : (
                  <>
                  <div className="admin-desktop-table" style={{ overflowX: 'auto' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div
                                  style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: 'var(--radius-sm)',
                                    background: '#f8fafc',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  {p.imageUrl ? (
                                    <img
                                      src={p.imageUrl}
                                      alt={p.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  ) : (
                                    <span>🧸</span>
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontWeight: '700', color: 'var(--text-dark)' }}>{p.name}</div>
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>ID: {p.id.slice(0, 8)}...</div>
                                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                                    ⏱️ Handling: <strong>{p.handlingTime || '1 Business Day'}</strong>
                                  </div>
                                  {(() => {
                                    const methods = parseProductShippingMethods(p.shippingOptions, p.shippingMethod);
                                    return (
                                      <div style={{ fontSize: '0.72rem', color: '#0369a1', marginTop: '2px' }}>
                                        🚚 {methods.length} Shipping Option{methods.length === 1 ? '' : 's'} Active
                                      </div>
                                    );
                                  })()}
                                  {p.hasOffer && (
                                    <div style={{ marginTop: '4px' }}>
                                      <span style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        background: '#fef3c7',
                                        color: '#b45309',
                                        border: '1px solid #fde68a',
                                        borderRadius: '6px',
                                        padding: '2px 8px',
                                        fontSize: '0.74rem',
                                        fontWeight: '700',
                                      }}>
                                        🎁 {p.offerType === 'SINGLE'
                                          ? `${p.offerName || 'Special'}: ${p.offerDiscountPercent}% OFF`
                                          : `Buy ${p.offerMinQuantity || 2} Get ${p.offerDiscountPercent}% OFF`}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                {(p.categoryName || 'General').split(',').map((catName, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      background: '#f1f5f9',
                                      color: '#334155',
                                      padding: '3px 8px',
                                      borderRadius: 'var(--radius-full)',
                                      fontSize: '0.78rem',
                                      fontWeight: '600',
                                    }}
                                  >
                                    {catName.trim()}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td>
                              <strong style={{ color: 'var(--primary)' }}>${Number(p.price).toFixed(2)}</strong>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{p.stockQuantity}</span>
                                <span style={{ fontSize: '0.78rem', color: p.stockQuantity <= 5 ? '#e53e3e' : '#10b981' }}>
                                  ({p.stockQuantity <= 0 ? 'Out' : p.stockQuantity <= 5 ? 'Low' : 'OK'})
                                </span>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                  type="button"
                                  className="btn-pill"
                                  style={{ background: '#ecfdf5', color: '#059669', padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() => handleQuickRestock(p)}
                                  title="Restock 15 units immediately"
                                >
                                  +15 Restock
                                </button>
                                <button
                                  type="button"
                                  className="btn-pill"
                                  style={{ background: '#f1f5f9', color: '#334155', padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() => handleOpenProductModal(p)}
                                  title="Edit Details"
                                >
                                  <Edit2 size={14} />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn-pill"
                                  style={{ background: '#fef2f2', color: '#ef4444', padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() => handleDeleteProduct(p)}
                                  title="Delete Product"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View: Products */}
                  <div className="admin-mobile-cards">
                    {filteredProducts.map((p) => (
                      <div key={p.id} className="admin-mobile-card">
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <div
                            style={{
                              width: '56px',
                              height: '56px',
                              borderRadius: '10px',
                              background: '#f8fafc',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              border: '1px solid var(--border-light)',
                            }}
                          >
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <span>🧸</span>
                            )}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: '800', color: 'var(--text-dark)', fontSize: '0.98rem', lineHeight: '1.3' }}>
                              {p.name}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                              <strong style={{ color: 'var(--primary)', fontSize: '1.05rem' }}>${Number(p.price).toFixed(2)}</strong>
                              <span
                                style={{
                                  fontSize: '0.76rem',
                                  fontWeight: '700',
                                  padding: '2px 8px',
                                  borderRadius: 'var(--radius-full)',
                                  background: p.stockQuantity <= 5 ? '#fef2f2' : '#ecfdf5',
                                  color: p.stockQuantity <= 5 ? '#e53e3e' : '#059669',
                                }}
                              >
                                Stock: {p.stockQuantity} ({p.stockQuantity <= 0 ? 'Out' : p.stockQuantity <= 5 ? 'Low' : 'OK'})
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {(p.categoryName || 'General').split(',').map((catName, idx) => (
                            <span
                              key={idx}
                              style={{
                                background: '#f1f5f9',
                                color: '#334155',
                                padding: '3px 9px',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                              }}
                            >
                              {catName.trim()}
                            </span>
                          ))}
                          {p.hasOffer && (
                            <span style={{ background: '#fef3c7', color: '#b45309', padding: '3px 9px', borderRadius: 'var(--radius-full)', fontSize: '0.74rem', fontWeight: '700' }}>
                              🎁 {p.offerType === 'SINGLE' ? `${p.offerDiscountPercent}% OFF` : `Buy ${p.offerMinQuantity || 2} Get ${p.offerDiscountPercent}% OFF`}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                          <button
                            type="button"
                            className="btn-pill"
                            style={{ flex: 1, justifyContent: 'center', background: '#ecfdf5', color: '#059669', padding: '8px 10px', fontSize: '0.8rem' }}
                            onClick={() => handleQuickRestock(p)}
                          >
                            +15 Restock
                          </button>
                          <button
                            type="button"
                            className="btn-pill"
                            style={{ flex: 1, justifyContent: 'center', background: '#f1f5f9', color: '#334155', padding: '8px 10px', fontSize: '0.8rem' }}
                            onClick={() => handleOpenProductModal(p)}
                          >
                            <Edit2 size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="btn-pill"
                            style={{ background: '#fef2f2', color: '#ef4444', padding: '8px 12px', fontSize: '0.8rem' }}
                            onClick={() => handleDeleteProduct(p)}
                            aria-label="Delete Product"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB: STORE CATEGORIES TABLE */}
        {activeTab === 'categories' && (
          <div>
            {categories.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🏷️</div>
                <h3 style={{ marginBottom: '8px', color: '#1e293b' }}>No categories created yet</h3>
                <p style={{ color: 'var(--text-muted)', margin: '0 0 16px 0', fontSize: '0.92rem' }}>
                  Organize your inventory by creating categories like Plush Toys, Storybooks, or Stationery.
                </p>
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  onClick={() => {
                    setNewCategoryName('');
                    setIsCategoryModalOpen(true);
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Plus size={16} />
                  <span>Add First Category</span>
                </button>
              </div>
            ) : (
              <div>
                {/* Category Search & Management Toolbar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    marginBottom: '18px',
                    flexWrap: 'wrap',
                    background: '#ffffff',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-light)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '480px' }}>
                    <Search
                      size={18}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Search categories by name or ID..."
                      value={categorySearch}
                      onChange={(e) => setCategorySearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 36px 9px 38px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.88rem',
                        outline: 'none',
                      }}
                    />
                    {categorySearch && (
                      <button
                        type="button"
                        onClick={() => setCategorySearch('')}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                        title="Clear search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.86rem', color: '#64748b', fontWeight: '600' }}>
                      Showing {filteredCategories.length} of {categories.length} categories
                    </span>
                  </div>
                </div>

                {filteredCategories.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '50px 20px', background: '#ffffff', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🔍</div>
                    <h4 style={{ margin: '0 0 6px 0', color: '#1e293b', fontSize: '1.05rem' }}>No matching categories</h4>
                    <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: '#64748b' }}>
                      No categories found matching "{categorySearch}".
                    </p>
                    <button
                      type="button"
                      className="btn-pill"
                      onClick={() => setCategorySearch('')}
                      style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        padding: '7px 16px',
                        fontSize: '0.82rem',
                        fontWeight: '600',
                      }}
                    >
                      Clear Category Search
                    </button>
                  </div>
                ) : (
                  <>
                  <div className="admin-desktop-table" style={{ overflowX: 'auto' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: '34%', padding: '14px 18px' }}>Category & ID</th>
                          <th style={{ width: '24%', padding: '14px 18px' }}>Linked Catalog Products</th>
                          <th style={{ width: '18%', padding: '14px 18px' }}>Storefront Status</th>
                          <th style={{ width: '12%', padding: '14px 18px' }}>Created Date</th>
                          <th style={{ width: '12%', padding: '14px 18px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCategories.map((cat) => {
                          const linkedProducts = products.filter((p) => {
                            const pCats = (p.categoryName || '').toLowerCase().split(',').map((s) => s.trim());
                            return pCats.includes((cat.name || '').toLowerCase()) || (p.categoryId && cat.id && String(p.categoryId) === String(cat.id));
                          });
                          const count = cat.productCount !== undefined && cat.productCount !== null
                            ? cat.productCount
                            : linkedProducts.length;

                          return (
                            <tr key={cat.id || cat.name} style={{ height: '76px' }}>
                              <td style={{ padding: '16px 18px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                  <div
                                    style={{
                                      width: '46px',
                                      height: '46px',
                                      borderRadius: '12px',
                                      background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                                      border: '1px solid #ddd6fe',
                                      color: '#7c3aed',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                      boxShadow: '0 2px 6px rgba(124, 58, 237, 0.1)',
                                    }}
                                  >
                                    <Tags size={22} />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.98rem' }}>{cat.name}</div>
                                    <div style={{ fontSize: '0.74rem', color: '#64748b', fontFamily: 'monospace', marginTop: '2px' }}>
                                      ID: {cat.id ? String(cat.id).slice(0, 8).toUpperCase() : 'SYSTEM'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '16px 18px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span
                                    style={{
                                      background: count > 0 ? '#ede9fe' : '#f1f5f9',
                                      color: count > 0 ? '#6d28d9' : '#64748b',
                                      padding: '6px 14px',
                                      borderRadius: 'var(--radius-full)',
                                      fontSize: '0.84rem',
                                      fontWeight: '700',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                    }}
                                  >
                                    📦 {count} {count === 1 ? 'Product' : 'Products'} Linked
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: '16px 18px' }}>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: 'var(--radius-full)',
                                    fontSize: '0.78rem',
                                    fontWeight: '700',
                                    background: count > 0 ? '#dcfce7' : '#fef3c7',
                                    color: count > 0 ? '#15803d' : '#b45309',
                                    border: count > 0 ? '1px solid #bbf7d0' : '1px solid #fde68a',
                                  }}
                                >
                                  {count > 0 ? '🟢 Active in Store' : '⚪ Unassigned'}
                                </span>
                              </td>
                              <td style={{ padding: '16px 18px' }}>
                                <div style={{ fontSize: '0.84rem', color: '#475569', fontWeight: '500' }}>
                                  {cat.createdAt ? new Date(cat.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Active Catalog'}
                                </div>
                              </td>
                              <td style={{ padding: '16px 18px', textAlign: 'right' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                  {count > 0 && (
                                    <button
                                      type="button"
                                      className="btn-pill"
                                      onClick={() => {
                                        setProductCategoryFilter(cat.name);
                                        setActiveTab('products');
                                      }}
                                      style={{
                                        background: '#f1f5f9',
                                        color: '#334155',
                                        border: '1px solid #cbd5e1',
                                        padding: '6px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: '600',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                      }}
                                      title={`View all ${count} products in ${cat.name}`}
                                    >
                                      <Filter size={13} />
                                      <span>View Items</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn-pill"
                                    style={{
                                      background: '#f0f9ff',
                                      color: '#0284c7',
                                      border: '1px solid #bae6fd',
                                      padding: '6px 12px',
                                      fontSize: '0.78rem',
                                      fontWeight: '600',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                    onClick={() => handleOpenEditCategory(cat)}
                                    title={`Edit category "${cat.name}"`}
                                  >
                                    <Edit2 size={13} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-pill"
                                    style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '6px 12px', fontSize: '0.78rem', fontWeight: '600' }}
                                    onClick={() => handleDeleteCategory(cat)}
                                    title="Delete Category"
                                  >
                                    <Trash2 size={13} />
                                    <span style={{ marginLeft: '4px' }}>Delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View: Categories */}
                  <div className="admin-mobile-cards">
                    {filteredCategories.map((cat) => {
                      const linkedProducts = products.filter((p) => {
                        const pCats = (p.categoryName || '').toLowerCase().split(',').map((s) => s.trim());
                        return pCats.includes((cat.name || '').toLowerCase()) || (p.categoryId && cat.id && String(p.categoryId) === String(cat.id));
                      });
                      const count = cat.productCount !== undefined && cat.productCount !== null ? cat.productCount : linkedProducts.length;
                      return (
                        <div key={cat.id || cat.name} className="admin-mobile-card">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <div
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '10px',
                                  background: '#f5f3ff',
                                  border: '1px solid #ddd6fe',
                                  color: '#7c3aed',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <Tags size={18} />
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.96rem' }}>{cat.name}</div>
                                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                  📦 {count} {count === 1 ? 'Product' : 'Products'}
                                </div>
                              </div>
                            </div>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '0.74rem',
                                fontWeight: '700',
                                background: count > 0 ? '#dcfce7' : '#fef3c7',
                                color: count > 0 ? '#15803d' : '#b45309',
                                flexShrink: 0,
                              }}
                            >
                              {count > 0 ? 'Active' : 'Empty'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                            {count > 0 && (
                              <button
                                type="button"
                                className="btn-pill"
                                onClick={() => {
                                  setProductCategoryFilter(cat.name);
                                  setActiveTab('products');
                                }}
                                style={{ flex: 1, justifyContent: 'center', background: '#f1f5f9', color: '#334155', padding: '7px 10px', fontSize: '0.78rem' }}
                              >
                                <Filter size={13} />
                                <span>Items</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-pill"
                              onClick={() => handleOpenEditCategory(cat)}
                              style={{ flex: 1, justifyContent: 'center', background: '#f0f9ff', color: '#0284c7', padding: '7px 10px', fontSize: '0.78rem' }}
                            >
                              <Edit2 size={13} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="btn-pill"
                              onClick={() => handleDeleteCategory(cat)}
                              style={{ background: '#fef2f2', color: '#ef4444', padding: '7px 12px', fontSize: '0.78rem' }}
                              aria-label="Delete Category"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CUSTOMER ORDERS TABLE */}
        {activeTab === 'orders' && (
          <div>
            {orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🛍️</div>
                <h3 style={{ marginBottom: '8px', color: '#1e293b' }}>No customer orders placed yet</h3>
                <p style={{ color: 'var(--text-muted)' }}>
                  When buyers checkout from the storefront, their orders appear here in real-time.
                </p>
              </div>
            ) : (
              <div>
                {/* Customer Orders Search & Filter Toolbar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    marginBottom: '18px',
                    flexWrap: 'wrap',
                    background: '#ffffff',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-light)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '480px' }}>
                    <Search
                      size={18}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Search customer by name, email, order #, tracking #, city..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 36px 9px 38px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.88rem',
                        outline: 'none',
                      }}
                    />
                    {orderSearch && (
                      <button
                        type="button"
                        onClick={() => setOrderSearch('')}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                        title="Clear search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.86rem',
                        color: '#334155',
                        background: '#ffffff',
                        cursor: 'pointer',
                        fontWeight: '600',
                      }}
                    >
                      <option value="ALL">All Statuses ({orders.length})</option>
                      <option value="Pending">Pending</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>

                    <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: '600' }}>
                      Showing {filteredOrders.length} of {orders.length} orders
                    </span>
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '50px 20px', background: '#ffffff', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🔍</div>
                    <h4 style={{ margin: '0 0 6px 0', color: '#1e293b', fontSize: '1.05rem' }}>No matching customer orders</h4>
                    <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: '#64748b' }}>
                      No orders found matching "{orderSearch}" {orderStatusFilter !== 'ALL' ? `with status "${orderStatusFilter}"` : ''}.
                    </p>
                    <button
                      type="button"
                      className="btn-pill"
                      onClick={() => {
                        setOrderSearch('');
                        setOrderStatusFilter('ALL');
                      }}
                      style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        padding: '7px 16px',
                        fontSize: '0.82rem',
                        fontWeight: '600',
                      }}
                    >
                      Clear Search Filters
                    </button>
                  </div>
                ) : (
                  <>
                  <div className="admin-desktop-table" style={{ overflowX: 'auto' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Delivery Destination</th>
                          <th>Shipping Method</th>
                          <th>Amount</th>
                          <th>Fulfillment Status</th>
                          <th>Tracking Information</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <div style={{ fontWeight: '800', fontSize: '0.88rem', fontFamily: 'monospace' }}>
                                #{o.id.slice(0, 8).toUpperCase()}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                {new Date(o.createdAt).toLocaleDateString()}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: '700' }}>{o.customerName}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{o.customerEmail}</div>
                            </td>
                            <td>
                              <div style={{ maxWidth: '200px', fontSize: '0.82rem', color: 'var(--text-dark)', lineHeight: '1.3' }}>
                                {formatShippingAddress(o.shippingAddress)}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.78rem', color: '#475569', maxWidth: '170px', lineHeight: '1.3' }}>
                                {o.shippingMethod || 'Standard USA Shipping'}
                              </div>
                            </td>
                            <td>
                              <strong style={{ color: 'var(--primary)', fontSize: '0.95rem' }}>
                                ${Number(o.totalAmount).toFixed(2)}
                              </strong>
                            </td>
                            <td>
                              <span
                                style={{
                                  background:
                                    o.orderStatus === 'Delivered'
                                      ? '#dcfce7'
                                      : o.orderStatus === 'Shipped'
                                        ? '#dbeafe'
                                        : o.orderStatus === 'Processing'
                                          ? '#fef3c7'
                                          : '#f1f5f9',
                                  color:
                                    o.orderStatus === 'Delivered'
                                      ? '#15803d'
                                      : o.orderStatus === 'Shipped'
                                        ? '#1d4ed8'
                                        : o.orderStatus === 'Processing'
                                          ? '#b45309'
                                          : '#475569',
                                  padding: '4px 10px',
                                  borderRadius: 'var(--radius-full)',
                                  fontSize: '0.8rem',
                                  fontWeight: '700',
                                  display: 'inline-block',
                                }}
                              >
                                {o.orderStatus}
                              </span>
                            </td>
                            {/* Tracking Information Column */}
                            <td>
                              {o.trackingNumber ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span
                                      style={{
                                        background: '#eff6ff',
                                        color: '#2563eb',
                                        fontSize: '0.72rem',
                                        fontWeight: '800',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                      }}
                                    >
                                      {o.shippingCarrier || 'USPS'}
                                    </span>
                                    <span style={{ fontFamily: 'monospace', fontWeight: '700', fontSize: '0.82rem', color: '#1e293b' }}>
                                      {o.trackingNumber}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {o.trackingUrl && (
                                      <a
                                        href={o.trackingUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          fontSize: '0.74rem',
                                          color: 'var(--primary)',
                                          textDecoration: 'underline',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          fontWeight: '600',
                                        }}
                                      >
                                        Track on Carrier <ExternalLink size={11} />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => openTrackingModal(o, o.orderStatus)}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: '0',
                                        color: '#64748b',
                                        fontSize: '0.74rem',
                                        cursor: 'pointer',
                                        textDecoration: 'underline',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '2px',
                                      }}
                                      title="Edit tracking number"
                                    >
                                      <Edit2 size={11} /> Edit
                                    </button>
                                  </div>
                                </div>
                              ) : o.orderStatus === 'Shipped' || o.orderStatus === 'Delivered' ? (
                                <button
                                  type="button"
                                  onClick={() => openTrackingModal(o, o.orderStatus)}
                                  className="btn-pill"
                                  style={{
                                    background: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a',
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <Truck size={12} /> + Add Tracking #
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>-</span>
                              )}
                            </td>
                            {/* Status Change & Action Cell */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <select
                                  value={o.orderStatus}
                                  onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                  className="form-input"
                                  style={{ padding: '6px 10px', fontSize: '0.8rem', fontWeight: '600', minWidth: '115px' }}
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Processing">Processing</option>
                                  <option value="Shipped">Shipped</option>
                                  <option value="Delivered">Delivered</option>
                                </select>
                                {o.orderStatus !== 'Shipped' && !o.trackingNumber && (
                                  <button
                                    type="button"
                                    onClick={() => openTrackingModal(o, 'Shipped')}
                                    style={{
                                      background: '#f1f5f9',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      padding: '6px 8px',
                                      color: '#475569',
                                      cursor: 'pointer',
                                      fontSize: '0.75rem',
                                      fontWeight: '600',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                    }}
                                    title="Ship & Add Tracking"
                                  >
                                    <Truck size={13} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View: Orders */}
                  <div className="admin-mobile-cards">
                    {filteredOrders.map((o) => (
                      <div key={o.id} className="admin-mobile-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: '800', fontSize: '0.95rem', fontFamily: 'monospace', color: '#0f172a' }}>
                              #{o.id.slice(0, 8).toUpperCase()}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {new Date(o.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <strong style={{ color: 'var(--primary)', fontSize: '1.05rem', display: 'block' }}>
                              ${Number(o.totalAmount).toFixed(2)}
                            </strong>
                            <span
                              style={{
                                background:
                                  o.orderStatus === 'Delivered'
                                    ? '#dcfce7'
                                    : o.orderStatus === 'Shipped'
                                      ? '#dbeafe'
                                      : o.orderStatus === 'Processing'
                                        ? '#fef3c7'
                                        : '#f1f5f9',
                                color:
                                  o.orderStatus === 'Delivered'
                                    ? '#15803d'
                                    : o.orderStatus === 'Shipped'
                                      ? '#1d4ed8'
                                      : o.orderStatus === 'Processing'
                                        ? '#b45309'
                                        : '#475569',
                                padding: '2px 9px',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '0.74rem',
                                fontWeight: '700',
                                display: 'inline-block',
                              }}
                            >
                              {o.orderStatus}
                            </span>
                          </div>
                        </div>

                        <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: '1.45', background: '#f8fafc', padding: '10px', borderRadius: '10px' }}>
                          <div><strong>{o.customerName}</strong> · {o.customerEmail}</div>
                          <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '3px' }}>{formatShippingAddress(o.shippingAddress)}</div>
                          <div style={{ color: '#0369a1', fontSize: '0.78rem', marginTop: '3px', fontWeight: '600' }}>
                            🚚 {o.shippingMethod || 'Standard USA Shipping'}
                          </div>
                        </div>

                        {o.trackingNumber && (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '0.8rem' }}>
                            <span>
                              <strong style={{ color: '#2563eb' }}>{o.shippingCarrier || 'USPS'}:</strong>{' '}
                              <span style={{ fontFamily: 'monospace', fontWeight: '700' }}>{o.trackingNumber}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openTrackingModal(o, o.orderStatus)}
                              style={{ color: '#64748b', textDecoration: 'underline', fontSize: '0.76rem' }}
                            >
                              Edit Tracking
                            </button>
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                          <select
                            value={o.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                            className="form-input"
                            style={{ flex: 1, padding: '8px 10px', fontSize: '0.84rem', fontWeight: '600' }}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Processing">Processing</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                          {!o.trackingNumber && (
                            <button
                              type="button"
                              onClick={() => openTrackingModal(o, 'Shipped')}
                              className="btn-pill"
                              style={{ background: '#fef3c7', color: '#b45309', padding: '8px 12px', fontSize: '0.78rem', fontWeight: '700' }}
                            >
                              <Truck size={13} />
                              <span>Add Tracking</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isProductModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsProductModalOpen(false)}
          style={{ zIndex: 1000, padding: '16px', overflowY: 'auto' }}
        >
          <div
            className="modal-box"
            style={{
              maxWidth: '880px',
              width: '95%',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '18px',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35)',
              padding: '28px',
              background: '#ffffff',
              position: 'relative',
              margin: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header with Title and Prominent Cut / Close Button */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '16px',
                marginBottom: '20px',
                borderBottom: '1.5px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: '#e0f2fe',
                    color: '#0284c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {editingProduct ? <Edit2 size={20} /> : <Plus size={22} />}
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: '700', color: '#0f172a' }}>
                    {editingProduct ? 'Edit Product Details' : 'Add New Product'}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                    {editingProduct ? 'Update product details in catalog' : 'Create and publish a new item to your store'}
                  </p>
                </div>
              </div>

              {/* High-visibility Close / Cut Button */}
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#fee2e2';
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.borderColor = '#fca5a5';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#f1f5f9';
                  e.currentTarget.style.color = '#475569';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                title="Cut / Close Modal (Esc)"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="form-group">
                <label className="form-label">Product Title *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Cuddle Buddy Polar Bear"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              {/* CATEGORIES SELECTION (MULTI-CATEGORY) */}
              <div className="form-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="form-label" style={{ margin: 0, fontWeight: '700' }}>
                    Categories * <span style={{ fontWeight: 'normal', color: '#64748b', fontSize: '0.8rem' }}>(select one or more)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCategoryName('');
                      setIsCategoryModalOpen(true);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#8b5cf6',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '0 4px',
                    }}
                    title="Create a new category immediately"
                  >
                    <Plus size={13} />
                    <span>New Category</span>
                  </button>
                </div>

                {/* Selected categories tags */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    minHeight: '38px',
                    padding: '6px 10px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    border: '1.5px solid #e2e8f0',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  {formCategories.length === 0 ? (
                    <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                      No categories selected. Choose from the list below.
                    </span>
                  ) : (
                    formCategories.map((catName) => (
                      <span
                        key={catName}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#ede9fe',
                          color: '#6d28d9',
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.82rem',
                          fontWeight: '600',
                        }}
                      >
                        {catName}
                        <button
                          type="button"
                          onClick={() => setFormCategories((prev) => prev.filter((c) => c !== catName))}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#7c3aed',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            padding: 0,
                          }}
                          title={`Remove ${catName}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Dropdown to add a category */}
                <select
                  className="form-input"
                  value=""
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    if (val === '__NEW__') {
                      setNewCategoryName('');
                      setIsCategoryModalOpen(true);
                    } else if (!formCategories.includes(val)) {
                      setFormCategories((prev) => [...prev, val]);
                    }
                  }}
                >
                  <option value="">➕ Click to add a category...</option>
                  {categories.map((c) => {
                    const isSelected = formCategories.includes(c.name);
                    return (
                      <option key={c.id || c.name} value={c.name} disabled={isSelected}>
                        {c.name} {isSelected ? '(Already added)' : ''}
                      </option>
                    );
                  })}
                  <option value="__NEW__" style={{ fontWeight: '700', color: '#8b5cf6' }}>
                    ➕ + Add New Category...
                  </option>
                </select>
              </div>

              <div className="admin-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    required
                    placeholder="19.99"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Quantity *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    placeholder="20"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                  />
                </div>
              </div>

              {/* PRODUCT IMAGE DRAG & DROP / DEVICE UPLOADER */}
              <ImageDropzone
                value={formImageUrl}
                onChange={setFormImageUrl}
                label="Product Image"
              />

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Describe material, softness, dimensions..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                />
              </div>

              {/* SPECIAL OFFER CONFIGURATION SECTION */}
              <div
                style={{
                  margin: '18px 0',
                  padding: '16px',
                  borderRadius: '14px',
                  border: formHasOffer ? '2px solid #f59e0b' : '1px solid #e2e8f0',
                  background: formHasOffer ? '#fffbeb' : '#f8fafc',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.35rem' }}>🎁</span>
                    <div>
                      <label
                        htmlFor="toggle-product-offer"
                        style={{
                          fontWeight: '700',
                          fontSize: '0.95rem',
                          color: '#0f172a',
                          cursor: 'pointer',
                          display: 'block',
                          margin: 0,
                        }}
                      >
                        Enable Promotional Offer
                      </label>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Provide volume discounts or a named single-item offer
                      </span>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <label style={{ position: 'relative', display: 'inline-block', width: '46px', height: '24px', cursor: 'pointer', margin: 0 }}>
                    <input
                      id="toggle-product-offer"
                      type="checkbox"
                      checked={formHasOffer}
                      onChange={(e) => setFormHasOffer(e.target.checked)}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: formHasOffer ? '#f59e0b' : '#cbd5e1',
                        borderRadius: '24px',
                        transition: 'background-color 0.2s ease',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          height: '18px',
                          width: '18px',
                          left: formHasOffer ? '25px' : '3px',
                          bottom: '3px',
                          backgroundColor: '#ffffff',
                          borderRadius: '50%',
                          transition: 'left 0.2s ease',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                        }}
                      />
                    </span>
                  </label>
                </div>

                {formHasOffer && (
                  <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #fef3c7' }}>
                    {/* Offer Type Selector */}
                    <div style={{ marginBottom: '14px' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#78350f', marginBottom: '8px', display: 'block' }}>
                        SELECT OFFER TYPE:
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setFormOfferType('BUY_X_GET_Y')}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: formOfferType === 'BUY_X_GET_Y' ? '2px solid #d97706' : '1px solid #cbd5e1',
                            background: formOfferType === 'BUY_X_GET_Y' ? '#ffffff' : '#f1f5f9',
                            color: formOfferType === 'BUY_X_GET_Y' ? '#92400e' : '#64748b',
                            fontWeight: '700',
                            fontSize: '0.86rem',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: formOfferType === 'BUY_X_GET_Y' ? '0 2px 8px rgba(217, 119, 6, 0.15)' : 'none',
                          }}
                        >
                          <span>📦 Buy ... Get ...% OFF</span>
                          <span style={{ fontSize: '0.74rem', fontWeight: '500' }}>Volume Quantity Tier</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFormOfferType('SINGLE')}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: formOfferType === 'SINGLE' ? '2px solid #d97706' : '1px solid #cbd5e1',
                            background: formOfferType === 'SINGLE' ? '#ffffff' : '#f1f5f9',
                            color: formOfferType === 'SINGLE' ? '#92400e' : '#64748b',
                            fontWeight: '700',
                            fontSize: '0.86rem',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: formOfferType === 'SINGLE' ? '0 2px 8px rgba(217, 119, 6, 0.15)' : 'none',
                          }}
                        >
                          <span>🏷️ Buy One Special</span>
                          <span style={{ fontSize: '0.74rem', fontWeight: '500' }}>Custom Name & % OFF</span>
                        </button>
                      </div>
                    </div>

                    {/* TIERED / VOLUME OFFER: Buy X Get Y% Off */}
                    {formOfferType === 'BUY_X_GET_Y' && (
                      <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                        <div style={{ fontSize: '0.82rem', color: '#92400e', marginBottom: '10px', fontWeight: '600' }}>
                          Editable quantity and discount rate:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '0.8rem' }}>Buy Quantity *</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Buy</span>
                              <input
                                type="number"
                                min="2"
                                max="100"
                                className="form-input"
                                style={{ padding: '8px 10px', fontSize: '0.9rem' }}
                                required={formHasOffer && formOfferType === 'BUY_X_GET_Y'}
                                placeholder="2"
                                value={formOfferMinQty}
                                onChange={(e) => setFormOfferMinQty(e.target.value)}
                              />
                              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>units</span>
                            </div>
                          </div>

                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '0.8rem' }}>Discount Percentage *</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Get</span>
                              <input
                                type="number"
                                min="1"
                                max="99"
                                step="1"
                                className="form-input"
                                style={{ padding: '8px 10px', fontSize: '0.9rem' }}
                                required={formHasOffer && formOfferType === 'BUY_X_GET_Y'}
                                placeholder="15"
                                value={formOfferDiscount}
                                onChange={(e) => setFormOfferDiscount(e.target.value)}
                              />
                              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#b45309' }}>% OFF</span>
                            </div>
                          </div>
                        </div>

                        {/* Live Preview */}
                        <div style={{ marginTop: '12px', padding: '10px', background: '#fefce8', borderRadius: '8px', border: '1px dashed #f59e0b', fontSize: '0.82rem' }}>
                          <div style={{ fontWeight: '700', color: '#b45309', marginBottom: '2px' }}>
                            🏷️ Offer Tag: Buy {formOfferMinQty || 2} Get {formOfferDiscount || 15}% OFF
                          </div>
                          {formPrice && !isNaN(parseFloat(formPrice)) && (
                            <div style={{ color: '#475569' }}>
                              Regular: ${parseFloat(formPrice).toFixed(2)} → If buying {formOfferMinQty || 2}+: <strong style={{ color: '#16a34a' }}>${(parseFloat(formPrice) * (1 - (parseFloat(formOfferDiscount) || 0) / 100)).toFixed(2)} each</strong>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* SINGLE BUY SPECIAL: Custom Name & % Off (Exclusive - other offers invisible) */}
                    {formOfferType === 'SINGLE' && (
                      <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                        <div style={{ fontSize: '0.82rem', color: '#b45309', marginBottom: '10px', fontWeight: '600' }}>
                          🔒 Single-item offer: other tiered offers are invisible.
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '12px' }}>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '0.8rem' }}>Custom Offer Name *</label>
                            <input
                              type="text"
                              className="form-input"
                              style={{ padding: '8px 10px', fontSize: '0.9rem' }}
                              required={formHasOffer && formOfferType === 'SINGLE'}
                              placeholder="e.g. Introductory Special"
                              value={formOfferName}
                              onChange={(e) => setFormOfferName(e.target.value)}
                            />
                          </div>

                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '0.8rem' }}>Discount Percentage *</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <input
                                type="number"
                                min="1"
                                max="99"
                                step="1"
                                className="form-input"
                                style={{ padding: '8px 10px', fontSize: '0.9rem' }}
                                required={formHasOffer && formOfferType === 'SINGLE'}
                                placeholder="20"
                                value={formOfferDiscount}
                                onChange={(e) => setFormOfferDiscount(e.target.value)}
                              />
                              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#b45309' }}>% OFF</span>
                            </div>
                          </div>
                        </div>

                        {/* Live Preview */}
                        <div style={{ marginTop: '12px', padding: '10px', background: '#fefce8', borderRadius: '8px', border: '1px dashed #f59e0b', fontSize: '0.82rem' }}>
                          <div style={{ fontWeight: '700', color: '#b45309', marginBottom: '2px' }}>
                            🏷️ Offer Tag: {formOfferName || 'Special Offer'} ({formOfferDiscount || 20}% OFF)
                          </div>
                          {formPrice && !isNaN(parseFloat(formPrice)) && (
                            <div style={{ color: '#475569' }}>
                              Original: <span style={{ textDecoration: 'line-through' }}>${parseFloat(formPrice).toFixed(2)}</span> → <strong style={{ color: '#16a34a' }}>Sale: ${(parseFloat(formPrice) * (1 - (parseFloat(formOfferDiscount) || 0) / 100)).toFixed(2)}</strong> (Save ${(parseFloat(formPrice) * ((parseFloat(formOfferDiscount) || 0) / 100)).toFixed(2)})
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* SHIPPING METHODS & DELIVERY SCHEDULE */}
              <div
                style={{
                  margin: '22px 0',
                  padding: '22px 24px',
                  borderRadius: '16px',
                  border: '1.5px solid #d4e7d7',
                  background: '#f8faf9',
                }}
              >
                {/* Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '18px',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Truck size={22} color="#1c3f24" strokeWidth={2.2} />
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '1.05rem', color: '#1c3f24' }}>
                        Shipping Methods & Delivery Schedule
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#5f7566', marginTop: '2px' }}>
                        Configure one or more delivery options with estimated delivery times and costs for buyers.
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddShippingMethodRow}
                    style={{
                      background: '#ffffff',
                      border: '1.5px solid #1c3f24',
                      color: '#1c3f24',
                      borderRadius: '10px',
                      padding: '8px 18px',
                      fontSize: '0.86rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.15s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    }}
                  >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>Add Shipping Method</span>
                  </button>
                </div>

                {/* List of Shipping Method Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
                  {formShippingMethods.map((method, index) => {
                    const allFlatPresetNames = SHIPPING_METHOD_PRESETS.map((o) => o.name);
                    const isCustomName = Boolean(method.isCustomName);
                    const isCustomTime = Boolean(method.isCustomTime);

                    return (
                      <div
                        key={method.id || index}
                        className="admin-shipping-row"
                        style={{
                          background: '#ffffff',
                          border: '1.5px solid #c2dec5',
                          borderRadius: '12px',
                          padding: '16px 20px',
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1.3fr) minmax(0, 0.9fr) 42px',
                          gap: '16px',
                          alignItems: 'end',
                          boxSizing: 'border-box',
                          width: '100%',
                          boxShadow: '0 1px 4px rgba(28, 63, 36, 0.04)',
                        }}
                      >
                        {/* SHIPPING METHOD */}
                        <div style={{ minWidth: 0 }}>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.74rem',
                              fontWeight: '800',
                              color: '#2d4a36',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              marginBottom: '8px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            SHIPPING METHOD
                          </label>

                          {isCustomName ? (
                            <div style={{ position: 'relative', width: '100%' }}>
                              <input
                                type="text"
                                autoFocus
                                placeholder="Type custom shipping method..."
                                value={method.name}
                                onChange={(e) => handleUpdateShippingMethodRow(index, 'name', e.target.value)}
                                style={{
                                  width: '100%',
                                  height: '42px',
                                  boxSizing: 'border-box',
                                  padding: '0 85px 0 14px',
                                  borderRadius: '8px',
                                  border: '1.5px solid #cbd5e1',
                                  fontSize: '0.92rem',
                                  color: '#1e293b',
                                  background: '#ffffff',
                                  outline: 'none',
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  handleUpdateShippingMethodRow(index, 'isCustomName', false);
                                  if (!allFlatPresetNames.includes(method.name)) {
                                    handleUpdateShippingMethodRow(index, 'name', 'Standard Shipping');
                                  }
                                }}
                                title="Switch back to presets dropdown"
                                style={{
                                  position: 'absolute',
                                  right: '6px',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  background: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  color: '#334155',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  padding: '4px 8px',
                                  lineHeight: '1.2',
                                }}
                              >
                                Presets ▾
                              </button>
                            </div>
                          ) : (
                            <select
                              value={method.name}
                              onChange={(e) => {
                                if (e.target.value === '__TYPE_CUSTOM__') {
                                  handleUpdateShippingMethodRow(index, 'isCustomName', true);
                                  handleUpdateShippingMethodRow(index, 'name', '');
                                } else {
                                  handleUpdateShippingMethodRow(index, 'name', e.target.value);
                                  const matched = SHIPPING_METHOD_PRESETS.find(
                                    (o) => o.name === e.target.value
                                  );
                                  if (matched) {
                                    if (!method.deliveryTime || method.deliveryTime === '3-5 business days' || method.deliveryTime === '7-14 business days') {
                                      handleUpdateShippingMethodRow(index, 'deliveryTime', matched.time);
                                    }
                                    if (matched.cost === 0 || method.cost === undefined || method.cost === '' || method.cost === 0 || method.cost === 9.99 || method.cost === 48.69) {
                                      handleUpdateShippingMethodRow(index, 'cost', matched.cost);
                                    }
                                  }
                                }
                              }}
                              style={{
                                width: '100%',
                                height: '42px',
                                boxSizing: 'border-box',
                                padding: '0 14px',
                                borderRadius: '8px',
                                border: '1.5px solid #cbd5e1',
                                fontSize: '0.92rem',
                                color: '#1e293b',
                                background: '#ffffff',
                                outline: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              {!allFlatPresetNames.includes(method.name) && method.name && method.name !== '__TYPE_CUSTOM__' && (
                                <option value={method.name}>{method.name}</option>
                              )}
                              {SHIPPING_METHOD_PRESETS.map((opt) => (
                                <option key={opt.name} value={opt.name}>
                                  {opt.name}
                                </option>
                              ))}
                              <option value="__TYPE_CUSTOM__">Type Custom Method...</option>
                            </select>
                          )}
                        </div>

                        {/* ESTIMATED DELIVERY TIME */}
                        <div style={{ minWidth: 0 }}>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.74rem',
                              fontWeight: '800',
                              color: '#2d4a36',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              marginBottom: '8px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            ESTIMATED DELIVERY TIME
                          </label>

                          {isCustomTime ? (
                            <div style={{ position: 'relative', width: '100%' }}>
                              <input
                                type="text"
                                autoFocus
                                placeholder="Type custom delivery time..."
                                value={method.deliveryTime}
                                onChange={(e) => handleUpdateShippingMethodRow(index, 'deliveryTime', e.target.value)}
                                style={{
                                  width: '100%',
                                  height: '42px',
                                  boxSizing: 'border-box',
                                  padding: '0 85px 0 14px',
                                  borderRadius: '8px',
                                  border: '1.5px solid #cbd5e1',
                                  fontSize: '0.92rem',
                                  color: '#1e293b',
                                  background: '#ffffff',
                                  outline: 'none',
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  handleUpdateShippingMethodRow(index, 'isCustomTime', false);
                                  if (!PRESET_DELIVERY_TIME_LIST.includes(method.deliveryTime)) {
                                    handleUpdateShippingMethodRow(index, 'deliveryTime', '3-5 business days');
                                  }
                                }}
                                title="Switch back to presets dropdown"
                                style={{
                                  position: 'absolute',
                                  right: '6px',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  background: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  color: '#334155',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  padding: '4px 8px',
                                  lineHeight: '1.2',
                                }}
                              >
                                Presets ▾
                              </button>
                            </div>
                          ) : (
                            <select
                              value={method.deliveryTime}
                              onChange={(e) => {
                                if (e.target.value === '__TYPE_CUSTOM__') {
                                  handleUpdateShippingMethodRow(index, 'isCustomTime', true);
                                  handleUpdateShippingMethodRow(index, 'deliveryTime', '');
                                } else {
                                  handleUpdateShippingMethodRow(index, 'deliveryTime', e.target.value);
                                }
                              }}
                              style={{
                                width: '100%',
                                height: '42px',
                                boxSizing: 'border-box',
                                padding: '0 14px',
                                borderRadius: '8px',
                                border: '1.5px solid #cbd5e1',
                                fontSize: '0.92rem',
                                color: '#1e293b',
                                background: '#ffffff',
                                outline: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              {!PRESET_DELIVERY_TIME_LIST.includes(method.deliveryTime) && method.deliveryTime && method.deliveryTime !== '__TYPE_CUSTOM__' && (
                                <option value={method.deliveryTime}>{method.deliveryTime}</option>
                              )}
                              {PRESET_DELIVERY_TIME_LIST.map((time) => (
                                <option key={time} value={time}>
                                  {time}
                                </option>
                              ))}
                              <option value="__TYPE_CUSTOM__">Type Custom Delivery Time...</option>
                            </select>
                          )}
                        </div>

                        {/* DELIVERY COST ($) */}
                        <div style={{ minWidth: 0 }}>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.74rem',
                              fontWeight: '800',
                              color: '#2d4a36',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              marginBottom: '8px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            DELIVERY COST ($)
                          </label>
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <span
                              style={{
                                position: 'absolute',
                                left: '12px',
                                color: '#64748b',
                                fontSize: '0.95rem',
                                fontWeight: '600',
                                pointerEvents: 'none',
                              }}
                            >
                              $
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={method.cost !== undefined && method.cost !== null ? method.cost : ''}
                              onChange={(e) => handleUpdateShippingMethodRow(index, 'cost', e.target.value)}
                              placeholder="0.00"
                              style={{
                                width: '100%',
                                height: '42px',
                                boxSizing: 'border-box',
                                padding: '0 12px 0 26px',
                                borderRadius: '8px',
                                border: '1.5px solid #cbd5e1',
                                fontSize: '0.92rem',
                                color: '#1e293b',
                                background: '#ffffff',
                                outline: 'none',
                              }}
                            />
                          </div>
                        </div>

                        {/* Delete Button */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleRemoveShippingMethodRow(index)}
                            title="Remove this shipping method"
                            style={{
                              height: '42px',
                              width: '42px',
                              background: 'transparent',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: '8px',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            <Trash2 size={20} color="#ef4444" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Row: Handling & Dispatch Time and Return Shipping & Policy Details */}
                <div
                  className="admin-grid-2"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 1fr) minmax(280px, 1.4fr)',
                    gap: '20px',
                    alignItems: 'flex-start',
                  }}
                >
                  {/* Handling & Dispatch Time */}
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.92rem',
                        fontWeight: '700',
                        color: '#1c3f24',
                        marginBottom: '8px',
                      }}
                    >
                      Handling & Dispatch Time
                    </label>
                    <select
                      value={formHandlingTimeChoice}
                      onChange={(e) => setFormHandlingTimeChoice(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: '8px',
                        border: '1.5px solid #cbd5e1',
                        fontSize: '0.92rem',
                        color: '#1e293b',
                        background: '#ffffff',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {[
                        '5 business days',
                        'Same day dispatch',
                        '1 business day',
                        '2 business days',
                        '3 business days',
                        '7 business days',
                        '10 business days',
                      ].map((ht) => (
                        <option key={ht} value={ht}>
                          {ht}
                        </option>
                      ))}
                      {![
                        '5 business days',
                        'Same day dispatch',
                        '1 business day',
                        '2 business days',
                        '3 business days',
                        '7 business days',
                        '10 business days',
                      ].includes(formHandlingTimeChoice) && (
                          <option value={formHandlingTimeChoice}>{formHandlingTimeChoice}</option>
                        )}
                    </select>
                  </div>

                  {/* Return Shipping & Policy Details */}
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.92rem',
                        fontWeight: '700',
                        color: '#1c3f24',
                        marginBottom: '8px',
                      }}
                    >
                      Return Shipping & Policy Details
                    </label>
                    <textarea
                      rows={2}
                      value={formReturnPolicy}
                      onChange={(e) => setFormReturnPolicy(e.target.value)}
                      placeholder="e.g. 30-Day Return Window. Buyer pays return shipping. Items must be unopened."
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1.5px solid #cbd5e1',
                        fontSize: '0.88rem',
                        color: '#1e293b',
                        background: '#ffffff',
                        outline: 'none',
                        resize: 'vertical',
                        lineHeight: '1.45',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Actions with Cancel (Cut) and Save */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  marginTop: '24px',
                  paddingTop: '16px',
                  borderTop: '1.5px solid #f1f5f9',
                }}
              >
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() => setIsProductModalOpen(false)}
                  style={{
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    padding: '10px 20px',
                    fontWeight: '600',
                  }}
                >
                  Cancel / Close
                </button>
                <button
                  type="submit"
                  className="btn-pill btn-primary"
                  disabled={savingProduct}
                  style={{
                    padding: '10px 24px',
                    fontWeight: '700',
                  }}
                >
                  {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product 🚀'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CATEGORY MODAL */}
      {isCategoryModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsCategoryModalOpen(false)}
          style={{ zIndex: 1100, padding: '16px' }}
        >
          <div
            className="modal-box"
            style={{
              maxWidth: '460px',
              width: '100%',
              borderRadius: '18px',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.4)',
              padding: '28px',
              background: '#ffffff',
              position: 'relative',
              margin: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '16px',
                marginBottom: '20px',
                borderBottom: '1.5px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    background: '#f3e8ff',
                    color: '#7c3aed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Tags size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', margin: 0, fontWeight: '700', color: '#0f172a' }}>
                    {editingCategory ? 'Edit Category' : 'Add New Category'}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                    {editingCategory ? `Update details for "${editingCategory.name}"` : 'Create a category for catalog grouping'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategory(null);
                  setNewCategoryName('');
                }}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                title="Close (Esc)"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label">Category Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Art & Crafts, School Bags, Storybooks"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  autoFocus
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  marginTop: '24px',
                  paddingTop: '16px',
                  borderTop: '1.5px solid #f1f5f9',
                }}
              >
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setEditingCategory(null);
                    setNewCategoryName('');
                  }}
                  style={{
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    padding: '9px 18px',
                    fontWeight: '600',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-pill"
                  disabled={savingCategory}
                  style={{
                    background: '#8b5cf6',
                    color: '#ffffff',
                    padding: '9px 22px',
                    fontWeight: '700',
                    boxShadow: '0 2px 10px rgba(139, 92, 246, 0.3)',
                  }}
                >
                  {savingCategory
                    ? (editingCategory ? 'Saving Changes...' : 'Creating...')
                    : (editingCategory ? 'Save Changes 💾' : 'Create Category 🏷️')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT TRACKING MODAL */}
      {isTrackingModalOpen && trackingModalOrder && (
        <div
          className="modal-backdrop"
          onClick={() => setIsTrackingModalOpen(false)}
          style={{ zIndex: 1100, padding: '16px' }}
        >
          <div
            className="modal-box"
            style={{
              maxWidth: '520px',
              width: '100%',
              borderRadius: '20px',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35)',
              padding: '28px',
              background: '#ffffff',
              position: 'relative',
              margin: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '16px',
                marginBottom: '20px',
                borderBottom: '1.5px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Truck size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#1e293b' }}>
                    {trackingModalOrder.trackingNumber ? 'Edit Tracking Information' : 'Add Tracking Number'}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Order #{trackingModalOrder.id.slice(0, 8).toUpperCase()} • {trackingModalOrder.customerName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTrackingModalOpen(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Destination summary */}
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '20px',
                fontSize: '0.82rem',
                color: '#334155',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div><strong>Deliver to:</strong> {formatShippingAddress(trackingModalOrder.shippingAddress)}</div>
              {trackingModalOrder.shippingMethod && (
                <div><strong>Selected Shipping:</strong> {trackingModalOrder.shippingMethod}</div>
              )}
            </div>

            <form onSubmit={handleSaveTracking}>
              {/* Carrier Selection */}
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label" style={{ fontWeight: '700', fontSize: '0.85rem' }}>
                  Shipping Carrier *
                </label>
                <select
                  className="form-input"
                  value={trackingCarrier}
                  onChange={(e) => setTrackingCarrier(e.target.value)}
                  style={{ fontWeight: '600' }}
                >
                  <option value="USPS">USPS (United States Postal Service)</option>
                  <option value="UPS">UPS (United Parcel Service)</option>
                  <option value="FedEx">FedEx</option>
                  <option value="DHL Express">DHL Express</option>
                  <option value="Amazon Shipping">Amazon Shipping</option>
                  <option value="Other">Other Carrier</option>
                </select>
              </div>

              {/* Tracking Number Input */}
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label" style={{ fontWeight: '700', fontSize: '0.85rem' }}>
                  Tracking Number *
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 9400 1000 0000 0000 0000 00 or 1Z9999999999999999"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  style={{ fontFamily: 'monospace', fontWeight: '700', letterSpacing: '0.5px' }}
                  required
                  autoFocus
                />
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  The buyer can use this tracking number to follow their package in real time.
                </div>
              </div>

              {/* Optional Custom Tracking URL */}
              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-label" style={{ fontWeight: '700', fontSize: '0.85rem' }}>
                  Custom Tracking URL (Optional)
                </label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="Leave blank to auto-generate official carrier URL"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  style={{ fontSize: '0.82rem' }}
                />
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  paddingTop: '16px',
                  borderTop: '1.5px solid #f1f5f9',
                }}
              >
                {!trackingModalOrder.trackingNumber && (
                  <button
                    type="button"
                    onClick={handleShipWithoutTracking}
                    disabled={savingTracking}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      fontSize: '0.82rem',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      padding: '8px',
                    }}
                  >
                    Ship without tracking
                  </button>
                )}

                <div style={{ display: 'flex', gap: '10px', marginLeft: 'auto' }}>
                  <button
                    type="button"
                    className="btn-pill"
                    onClick={() => setIsTrackingModalOpen(false)}
                    style={{
                      background: '#f1f5f9',
                      color: '#475569',
                      border: '1px solid #cbd5e1',
                      padding: '9px 18px',
                      fontWeight: '600',
                      fontSize: '0.85rem',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-pill"
                    disabled={savingTracking}
                    style={{
                      background: '#2563eb',
                      color: '#ffffff',
                      padding: '9px 22px',
                      fontWeight: '700',
                      fontSize: '0.85rem',
                      boxShadow: '0 2px 10px rgba(37, 99, 235, 0.3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Truck size={16} />
                    {savingTracking ? 'Saving...' : 'Save & Mark as Shipped'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ADMIN PROFILE MODAL */}
      {adminUser && (
        <EditProfileModal
          isOpen={isEditProfileOpen}
          onClose={() => setIsEditProfileOpen(false)}
          user={adminUser}
          token={adminToken}
          onProfileUpdated={(updated) => {
            setAdminUser(updated);
            notify('Admin profile updated successfully!');
          }}
          title="Edit Admin Profile"
        />
      )}
    </div>
  );
}
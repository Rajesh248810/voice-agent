import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const AdminDashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'products', 'coupons'

    // Data States
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [coupons, setCoupons] = useState([]);
    const [categories, setCategories] = useState([]);

    // UI States
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    // Products Modal State
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [newProduct, setNewProduct] = useState({
        name: '', description: '', price: '', category: '', is_veg: true, min_quantity: 1, is_available: true
    });

    // Coupons Modal State
    const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
    const [newCoupon, setNewCoupon] = useState({ code: '', discount_percentage: '', min_order_amount: '', max_discount_amount: '', is_active: true });

    // Categories Modal State
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [newCategory, setNewCategory] = useState({ name: '', description: '' });

    // Order View Modal State
    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
    const [selectedOrderToView, setSelectedOrderToView] = useState(null);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        setIsLoading(true);
        try {
            const [ordersRes, productsRes, couponsRes, catRes] = await Promise.all([
                api.get('orders/orders/'),
                api.get('products/list/'),
                api.get('orders/coupons/'),
                api.get('products/categories/')
            ]);
            setOrders(ordersRes.data);
            setProducts(productsRes.data);
            setCoupons(couponsRes.data);
            setCategories(catRes.data);
        } catch (err) {
            console.error("Failed to fetch admin data", err);
            setError("Failed to load dashboard data.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // --- ORDER ACTIONS ---
    const updateOrderStatus = async (orderId, newStatus) => {
        try {
            await api.patch(`orders/orders/${orderId}/`, { status: newStatus });
            setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        } catch (err) {
            alert("Failed to update order status");
        }
    };

    const deleteOrder = async (orderId) => {
        if (!window.confirm("Are you sure you want to permanently delete this order?")) return;
        try {
            await api.delete(`orders/orders/${orderId}/`);
            setOrders(orders.filter(o => o.id !== orderId));
        } catch (err) {
            alert("Failed to delete order");
        }
    };

    // --- CATEGORY ACTIONS ---
    const handleCreateCategory = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('name', newCategory.name);
            formData.append('description', newCategory.description);
            // Optionally add image logic here later

            const res = await api.post('products/categories/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setCategories([res.data, ...categories]);
            setIsCategoryModalOpen(false);
            setNewCategory({ name: '', description: '' });
        } catch (err) {
            alert("Failed to create category");
            console.error(err);
        }
    };

    const deleteCategory = async (categoryId) => {
        if (!window.confirm("WARNING: Deleting a category will cascade and DELETE ALL PRODUCTS within it. Continue?")) return;
        try {
            await api.delete(`products/categories/${categoryId}/`);
            setCategories(categories.filter(c => c.id !== categoryId));
            setProducts(products.filter(p => p.category !== categoryId)); // Clean local state
        } catch (err) {
            alert("Failed to delete category. Make sure you have admin rights.");
        }
    };

    // --- PRODUCT ACTIONS ---
    const deleteProduct = async (productId) => {
        if (!window.confirm("Are you sure you want to delete this product?")) return;
        try {
            await api.delete(`products/list/${productId}/`);
            setProducts(products.filter(p => p.id !== productId));
        } catch (err) {
            alert("Failed to delete product");
        }
    };

    const handleCreateProduct = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            Object.keys(newProduct).forEach(key => formData.append(key, newProduct[key]));
            const res = await api.post('products/list/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setProducts([res.data, ...products]);
            setIsProductModalOpen(false);
            setNewProduct({ name: '', description: '', price: '', category: '', is_veg: true, is_available: true });
        } catch (err) {
            alert("Failed to create product");
            console.error(err);
        }
    };

    // --- COUPON ACTIONS ---
    const handleCreateCoupon = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('orders/coupons/', newCoupon);
            setCoupons([res.data, ...coupons]);
            setIsCouponModalOpen(false);
            setNewCoupon({ code: '', discount_percentage: '', min_order_amount: '', max_discount_amount: '', is_active: true });
        } catch (err) {
            alert("Failed to create coupon");
            console.error(err);
        }
    };

    const toggleCouponActive = async (coupon) => {
        try {
            await api.patch(`orders/coupons/${coupon.id}/`, { is_active: !coupon.is_active });
            setCoupons(coupons.map(c => c.id === coupon.id ? { ...c, is_active: !c.is_active } : c));
        } catch (err) {
            alert("Failed to toggle coupon");
        }
    };

    const deleteCoupon = async (couponId) => {
        if (!window.confirm("Are you sure you want to delete this coupon?")) return;
        try {
            await api.delete(`orders/coupons/${couponId}/`);
            setCoupons(coupons.filter(c => c.id !== couponId));
        } catch (err) {
            alert("Failed to delete coupon");
        }
    };

    const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.bill?.total_amount || 0), 0);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex flex-col font-sans">
            <nav className="bg-indigo-700 text-white p-4 shadow-lg flex justify-between items-center z-10 relative">
                <h1 className="text-xl font-bold tracking-wide flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    Admin Command Center
                </h1>
                <div className="flex gap-4 items-center">
                    <span className="text-sm bg-indigo-800 px-3 py-1 rounded-full border border-indigo-600 shadow-sm">{user?.role?.toUpperCase()}</span>
                    <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 px-4 py-1.5 rounded-md transition-all text-sm font-semibold shadow">Logout</button>
                </div>
            </nav>

            <div className="flex flex-1 overflow-hidden relative">
                {/* Sidebar */}
                <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-md flex flex-col pt-6 z-10 flex-shrink-0">
                    <button
                        onClick={() => setActiveTab('orders')}
                        className={`px-6 py-4 text-left font-medium transition flex items-center gap-3 ${activeTab === 'orders' ? 'border-l-4 border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'border-l-4 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
                        Orders Management
                    </button>
                    <button
                        onClick={() => setActiveTab('products')}
                        className={`px-6 py-4 text-left font-medium transition flex items-center gap-3 ${activeTab === 'products' ? 'border-l-4 border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'border-l-4 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
                        Products Catalog
                    </button>
                    <button
                        onClick={() => setActiveTab('coupons')}
                        className={`px-6 py-4 text-left font-medium transition flex items-center gap-3 ${activeTab === 'coupons' ? 'border-l-4 border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'border-l-4 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                        Coupons & Offers
                    </button>
                    <button
                        onClick={() => setActiveTab('categories')}
                        className={`px-6 py-4 text-left font-medium transition flex items-center gap-3 ${activeTab === 'categories' ? 'border-l-4 border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'border-l-4 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg>
                        Menu Categories
                    </button>
                </aside>

                {/* Main Content */}
                <main className="flex-1 p-8 overflow-y-auto w-full">
                    {/* Top Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Orders</h4>
                                <p className="text-3xl font-black text-gray-800 dark:text-gray-100 mt-1">{orders.length}</p>
                            </div>
                            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Revenue</h4>
                                <p className="text-3xl font-black text-green-600 dark:text-green-400 mt-1">₹{totalRevenue.toFixed(2)}</p>
                            </div>
                            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Active Products</h4>
                                <p className="text-3xl font-black text-gray-800 dark:text-gray-100 mt-1">{products.length}</p>
                            </div>
                            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/50 rounded-full flex items-center justify-center text-orange-600 dark:text-orange-400">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path></svg>
                            </div>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                            {/* ORDERS TAB */}
                            {activeTab === 'orders' && (
                                <div>
                                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
                                        <h3 className="text-xl font-bold flex items-center gap-2">
                                            Live Order Queue
                                        </h3>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-sm uppercase text-gray-500 dark:text-gray-400">
                                                    <th className="p-4 font-semibold">Order ID</th>
                                                    <th className="p-4 font-semibold">Customer</th>
                                                    <th className="p-4 font-semibold">Items</th>
                                                    <th className="p-4 font-semibold">Total</th>
                                                    <th className="p-4 font-semibold">Method</th>
                                                    <th className="p-4 font-semibold flex items-center gap-1">Status</th>
                                                    <th className="p-4 font-semibold text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                                {orders.map(order => (
                                                    <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                                                        <td className="p-4 font-bold text-indigo-600 dark:text-indigo-400">#{order.id}</td>
                                                        <td className="p-4">
                                                            <div className="font-semibold text-sm">{order.customer || 'Unknown'}</div>
                                                            <div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString()}</div>
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="text-sm max-w-[200px] truncate" title={order.items.map(i => `${i.quantity}x ${i.item_name}`).join(', ')}>
                                                                {order.items.length} unique items
                                                            </div>
                                                        </td>
                                                        <td className="p-4 font-bold text-green-600">₹{order.bill?.total_amount || '0.00'}</td>
                                                        <td className="p-4 text-sm">
                                                            <span className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-1 rounded text-xs font-bold uppercase">{order.payment_method}</span>
                                                            <div className="text-xs text-gray-500 mt-1">{order.source_channel || 'Web'}</div>
                                                        </td>
                                                        <td className="p-4">
                                                            <select
                                                                value={order.status}
                                                                onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                                                className={`text-sm rounded border-gray-300 dark:border-gray-600 p-1.5 font-semibold focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 outline-none
                                                                    ${order.status === 'delivered' ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : ''}
                                                                    ${order.status === 'pending' ? 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' : ''}
                                                                    ${order.status === 'cancelled' ? 'text-red-600 bg-red-50 dark:bg-red-900/20' : ''}`}
                                                            >
                                                                <option value="pending">Pending</option>
                                                                <option value="processing">Processing</option>
                                                                <option value="shipped">Shipped</option>
                                                                <option value="delivered">Delivered</option>
                                                                <option value="cancelled">Cancelled</option>
                                                            </select>
                                                        </td>
                                                        <td className="p-4 text-right flex justify-end gap-2">
                                                            <button
                                                                onClick={() => { setSelectedOrderToView(order); setIsOrderModalOpen(true); }}
                                                                className="text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/30 p-2 rounded transition-colors"
                                                                title="View Details & Print Receipt"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                                                            </button>
                                                            <button
                                                                onClick={() => deleteOrder(order.id)}
                                                                className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded transition-colors"
                                                                title="Delete Order"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {orders.length === 0 && (
                                                    <tr>
                                                        <td colSpan="7" className="p-8 text-center text-gray-500">No orders found.</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* CATEGORIES TAB */}
                            {activeTab === 'categories' && (
                                <div>
                                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
                                        <h3 className="text-xl font-bold">Menu Categories Master</h3>
                                        <button onClick={() => setIsCategoryModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow-sm transition text-sm flex items-center gap-2">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                                            Add Category
                                        </button>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                        {categories.map(cat => (
                                            <div key={cat.id} className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 bg-white dark:bg-gray-800 shadow-sm flex flex-col items-center text-center relative group">
                                                <button
                                                    onClick={() => deleteCategory(cat.id)}
                                                    className="absolute top-2 right-2 text-red-500 hover:bg-red-50 p-1.5 rounded opacity-0 group-hover:opacity-100 transition"
                                                    title="Delete Category"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                </button>
                                                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-black text-2xl mb-3">
                                                    {cat.name.charAt(0).toUpperCase()}
                                                </div>
                                                <h4 className="font-bold text-lg text-gray-800 dark:text-gray-100">{cat.name}</h4>
                                                <p className="text-xs text-gray-500 mt-2 line-clamp-2">{cat.description || "No description provided."}</p>
                                                <div className="mt-4 text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">{products.filter(p => p.category === cat.id).length} Products</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* PRODUCTS TAB */}
                            {activeTab === 'products' && (
                                <div>
                                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
                                        <h3 className="text-xl font-bold">Menu / Products Catalog</h3>
                                        <button onClick={() => setIsProductModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow-sm transition text-sm flex items-center gap-2">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                                            Add New Product
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
                                        {products.map(product => (
                                            <div key={product.id} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-lg transition-shadow bg-white dark:bg-gray-800 flex flex-col group relative">
                                                <div className="h-40 bg-gray-100 dark:bg-gray-700 relative overflow-hidden">
                                                    {product.images && product.images.length > 0 ? (
                                                        <img
                                                            src={product.images[0].image.startsWith('http') ? product.images[0].image : `http://localhost:8000${product.images[0].image}`}
                                                            alt={product.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                                                    )}
                                                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={e => { e.preventDefault(); deleteProduct(product.id); }}
                                                            className="bg-red-500 hover:bg-red-600 text-white p-2 rounded shadow transition"
                                                            title="Delete Product"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="p-4 flex-1 flex flex-col">
                                                    <h4 className="font-bold text-lg mb-1 line-clamp-1">{product.name}</h4>
                                                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{product.description}</p>
                                                    <div className="mt-auto flex items-center justify-between">
                                                        <span className="font-bold text-green-600 text-lg">₹{product.price}</span>
                                                        {product.is_veg ? (
                                                            <span className="text-xs bg-green-100 text-green-800 border border-green-200 px-2 py-1 rounded-full font-bold">VEG</span>
                                                        ) : (
                                                            <span className="text-xs bg-red-100 text-red-800 border border-red-200 px-2 py-1 rounded-full font-bold">NON-VEG</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* COUPONS TAB */}
                            {activeTab === 'coupons' && (
                                <div>
                                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
                                        <h3 className="text-xl font-bold">Promotional Coupons</h3>
                                        <button onClick={() => setIsCouponModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow-sm transition text-sm flex items-center gap-2">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                                            Create Coupon
                                        </button>
                                    </div>
                                    <div className="p-6">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {coupons.map(coupon => (
                                                <div key={coupon.id} className={`border rounded-xl p-5 shadow-sm transition flex flex-col relative ${coupon.is_active ? 'border-indigo-200 bg-indigo-50/30 dark:border-indigo-800/50 dark:bg-indigo-900/10' : 'border-gray-200 bg-gray-50 opacity-70 dark:border-gray-700 dark:bg-gray-800'}`}>
                                                    <div className="absolute top-4 right-4 flex gap-2">
                                                        <button
                                                            onClick={() => deleteCoupon(coupon.id)}
                                                            className="text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 p-1.5 rounded transition"
                                                            title="Delete Coupon"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                        </button>
                                                    </div>
                                                    <div className="mb-2">
                                                        <span className="bg-gray-900 text-white font-mono font-bold px-3 py-1 rounded text-lg tracking-wider border border-gray-700 shadow-sm">{coupon.code}</span>
                                                    </div>
                                                    <h4 className="font-semibold text-gray-800 dark:text-gray-200 mt-2">Discount: {coupon.discount_percentage}% OFF</h4>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                        Min Order: ₹{coupon.min_order_amount} <br />
                                                        Max Discount: ₹{coupon.max_discount_amount || 'None'}
                                                    </p>
                                                    <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
                                                        <span className={`text-sm font-bold flex items-center gap-1 ${coupon.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                                                            {coupon.is_active ? (
                                                                <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg> Active</>
                                                            ) : 'Inactive'}
                                                        </span>
                                                        <button
                                                            onClick={() => toggleCouponActive(coupon)}
                                                            className={`text-xs font-bold px-3 py-1.5 rounded uppercase tracking-wide transition ${coupon.is_active ? 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300' : 'bg-green-100 text-green-700 border border-green-200 hover:bg-green-200'}`}
                                                        >
                                                            {coupon.is_active ? 'Deactivate' : 'Activate'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                        </div>
                    )}
                </main>
            </div>

            {/* PRODUCT CREATION MODAL */}
            {isProductModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xl font-bold">Add New Product</h3>
                            <button onClick={() => setIsProductModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>
                        <form onSubmit={handleCreateProduct} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold mb-1">Product Name</label>
                                <input required type="text" value={newProduct.name} onChange={e => setNewProduct({ ...newProduct, name: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold mb-1">Category</label>
                                <select required value={newProduct.category} onChange={e => setNewProduct({ ...newProduct, category: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600">
                                    <option value="">Select a category</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold mb-1">Price (₹)</label>
                                    <input required type="number" step="0.01" value={newProduct.price} onChange={e => setNewProduct({ ...newProduct, price: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div className="flex items-center gap-2 mt-7">
                                    <input type="checkbox" id="is_veg" checked={newProduct.is_veg} onChange={e => setNewProduct({ ...newProduct, is_veg: e.target.checked })} className="w-4 h-4 text-indigo-600" />
                                    <label htmlFor="is_veg" className="font-bold">Is Vegetarian?</label>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold mb-1">Min Order Qty</label>
                                    <input required type="number" min="1" value={newProduct.min_quantity} onChange={e => setNewProduct({ ...newProduct, min_quantity: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div className="flex items-center gap-2 mt-7">
                                    <input type="checkbox" id="is_available" checked={newProduct.is_available} onChange={e => setNewProduct({ ...newProduct, is_available: e.target.checked })} className="w-4 h-4 text-indigo-600" />
                                    <label htmlFor="is_available" className="font-bold">Is Available (In Stock)?</label>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold mb-1">Description</label>
                                <textarea required rows="3" value={newProduct.description} onChange={e => setNewProduct({ ...newProduct, description: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600"></textarea>
                            </div>
                            <div className="flex justify-end pt-4">
                                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg transition">Create Product</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* COUPON CREATION MODAL */}
            {isCouponModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xl font-bold">Create Coupon</h3>
                            <button onClick={() => setIsCouponModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>
                        <form onSubmit={handleCreateCoupon} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold mb-1">Coupon Code</label>
                                <input required type="text" placeholder="e.g. WELCOME50" value={newCoupon.code} onChange={e => setNewCoupon({ ...newCoupon, code: e.target.value })} className="font-mono uppercase w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold mb-1">Discount (%)</label>
                                    <input required type="number" min="1" max="100" value={newCoupon.discount_percentage} onChange={e => setNewCoupon({ ...newCoupon, discount_percentage: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div className="flex items-center gap-2 mt-7">
                                    <input type="checkbox" id="is_active" checked={newCoupon.is_active} onChange={e => setNewCoupon({ ...newCoupon, is_active: e.target.checked })} className="w-4 h-4 text-indigo-600" />
                                    <label htmlFor="is_active" className="font-bold">Active globally</label>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold mb-1">Min Order (₹)</label>
                                    <input required type="number" step="0.01" value={newCoupon.min_order_amount} onChange={e => setNewCoupon({ ...newCoupon, min_order_amount: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold mb-1">Max Cap (₹)</label>
                                    <input placeholder="No limit if blank" type="number" step="0.01" value={newCoupon.max_discount_amount} onChange={e => setNewCoupon({ ...newCoupon, max_discount_amount: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                            </div>
                            <div className="flex justify-end pt-4">
                                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg transition">Create Coupon</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CATEGORY CREATION MODAL */}
            {isCategoryModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xl font-bold">New Category</h3>
                            <button onClick={() => setIsCategoryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>
                        <form onSubmit={handleCreateCategory} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold mb-1">Category Name</label>
                                <input required type="text" placeholder="e.g. Burgers, Thalis" value={newCategory.name} onChange={e => setNewCategory({ ...newCategory, name: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold mb-1">Description</label>
                                <textarea rows="3" value={newCategory.description} onChange={e => setNewCategory({ ...newCategory, description: e.target.value })} className="w-full border rounded-lg p-2 dark:bg-gray-700 dark:border-gray-600"></textarea>
                            </div>
                            <div className="flex justify-end pt-4">
                                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg transition">Save Category</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;

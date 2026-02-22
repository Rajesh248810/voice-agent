import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const CustomerDashboard = () => {
    const { user } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);
    const [walletBal, setWalletBal] = useState(0);
    const [addresses, setAddresses] = useState([]);

    // Address Form State
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [addressForm, setAddressForm] = useState({ title: '', street_address: '', city: '', state: '', postal_code: '', is_default: false });

    // Order Details Modal State
    const [selectedOrder, setSelectedOrder] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [walletRes, addressRes, ordersRes] = await Promise.all([
                api.get('/users/wallet/'),
                api.get('/users/addresses/'),
                api.get('/orders/orders/')
            ]);
            setWalletBal(walletRes.data.coins || 0);
            setAddresses(addressRes.data);
            setOrders(ordersRes.data);
        } catch (err) {
            console.error("Failed to fetch dashboard data:", err);
        }
    };

    const handleAddressSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/users/addresses/', addressForm);
            setShowAddressForm(false);
            setAddressForm({ title: '', street_address: '', city: '', state: '', postal_code: '', is_default: false });
            fetchData();
        } catch (err) {
            console.error("Failed to add address", err);
        }
    };

    const deleteAddress = async (id) => {
        try {
            await api.delete(`/users/addresses/${id}/`);
            fetchData();
        } catch (err) {
            console.error("Failed to delete address", err);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-start md:items-center">
                    <div>
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Welcome, {user?.name}</h1>
                        <p className="text-gray-500 mt-1">{user?.phone_number}</p>
                    </div>
                    <div className="mt-4 md:mt-0 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-500 px-6 py-4 rounded-2xl flex items-center gap-4">
                        <div className="bg-yellow-500 text-white rounded-full p-2">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        </div>
                        <div>
                            <p className="text-sm font-bold uppercase tracking-wider opacity-80">Wallet Balance</p>
                            <p className="text-2xl font-black">{walletBal} Coins</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Address Management */}
                    <div className="lg:col-span-1 space-y-8">
                        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Saved Addresses</h2>
                                <button onClick={() => setShowAddressForm(!showAddressForm)} className="text-red-500 hover:text-red-600 font-semibold bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg transition-colors">
                                    + Add New
                                </button>
                            </div>

                            {showAddressForm && (
                                <form onSubmit={handleAddressSubmit} className="mb-8 space-y-4 bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                    <input type="text" placeholder="Title (e.g. Home)" className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-800 outline-none focus:border-red-500" value={addressForm.title} onChange={e => setAddressForm({ ...addressForm, title: e.target.value })} required />
                                    <textarea placeholder="Street Address" className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-800 outline-none focus:border-red-500" value={addressForm.street_address} onChange={e => setAddressForm({ ...addressForm, street_address: e.target.value })} required></textarea>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input type="text" placeholder="City" className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-800 outline-none focus:border-red-500" value={addressForm.city} onChange={e => setAddressForm({ ...addressForm, city: e.target.value })} required />
                                        <input type="text" placeholder="State" className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-800 outline-none focus:border-red-500" value={addressForm.state} onChange={e => setAddressForm({ ...addressForm, state: e.target.value })} required />
                                    </div>
                                    <input type="text" placeholder="Postal Code" className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-800 outline-none focus:border-red-500" value={addressForm.postal_code} onChange={e => setAddressForm({ ...addressForm, postal_code: e.target.value })} required />
                                    <label className="flex items-center space-x-2 text-gray-700 dark:text-gray-300">
                                        <input type="checkbox" checked={addressForm.is_default} onChange={e => setAddressForm({ ...addressForm, is_default: e.target.checked })} className="form-checkbox text-red-500 rounded" />
                                        <span>Set as default address</span>
                                    </label>
                                    <button type="submit" className="w-full py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg transition-colors">Save Address</button>
                                </form>
                            )}

                            <div className="space-y-4">
                                {addresses.length === 0 ? (
                                    <p className="text-gray-500 text-center py-6">No saved addresses.</p>
                                ) : (
                                    addresses.map(addr => (
                                        <div key={addr.id} className="p-4 border border-gray-100 dark:border-gray-700 rounded-xl relative group hover:border-red-300 transition-colors">
                                            {addr.is_default && <span className="absolute -top-3 right-4 bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full shadow-sm">Default</span>}
                                            <h3 className="font-bold flex items-center gap-2 mb-1 text-gray-900 dark:text-white">
                                                {addr.title}
                                            </h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{addr.street_address}, {addr.city}, {addr.state} - {addr.postal_code}</p>
                                            <button onClick={() => deleteAddress(addr.id)} className="absolute bottom-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Order History */}
                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                            <h2 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">Recent Orders</h2>
                            <div className="space-y-4">
                                {orders.length === 0 ? (
                                    <div className="text-center py-12 text-gray-400">
                                        <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                                        <p className="text-lg">You haven't placed any orders yet.</p>
                                    </div>
                                ) : (
                                    orders.map(order => (
                                        <div key={order.id} className="border border-gray-100 dark:border-gray-700 rounded-2xl p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-md transition-shadow">
                                            <div>
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className="font-bold text-lg text-gray-900 dark:text-white">Order #{order.id}</span>
                                                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                                        order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                                            'bg-blue-100 text-blue-700'
                                                        }`}>
                                                        {order.status.toUpperCase()}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500 mb-1">Placed on: {new Date(order.created_at).toLocaleDateString()}</p>
                                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment: {order.payment_method === 'razorpay' ? 'Online Paid' : 'Cash on Delivery'}</p>
                                            </div>
                                            <div className="text-right w-full sm:w-auto mt-4 sm:mt-0">
                                                <p className="text-xl font-black text-gray-900 dark:text-white mb-2">₹{order.bill?.total_amount || '0.00'}</p>
                                                <button onClick={() => setSelectedOrder(order)} className="text-red-500 font-semibold hover:text-red-600 transition-colors bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg text-sm">View Details</button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm pr-4">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in-up border border-gray-100 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Order #{selectedOrder.id} Details</h3>
                                <p className="text-sm text-gray-500 mt-1">{new Date(selectedOrder.created_at).toLocaleString()}</p>
                            </div>
                            <button onClick={() => setSelectedOrder(null)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 space-y-6">
                            {/* Order Status Badge */}
                            <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                                <span className="font-semibold text-gray-700 dark:text-gray-300">Status</span>
                                <span className={`px-4 py-1.5 text-sm font-bold rounded-full uppercase ${selectedOrder.status === 'delivered' ? 'bg-green-100 text-green-700' : selectedOrder.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                    {selectedOrder.status}
                                </span>
                            </div>

                            {/* Delivery Address */}
                            <div className="bg-gray-50 dark:bg-gray-700/30 p-5 rounded-2xl border border-gray-100 dark:border-gray-700">
                                <h4 className="font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                                    Delivery Address
                                </h4>
                                {selectedOrder.delivery_address ? (
                                    <div className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                                        <p className="font-semibold text-gray-800 dark:text-gray-200">{selectedOrder.delivery_address.title || 'Home'}</p>
                                        <p>{selectedOrder.delivery_address.street_address}</p>
                                        <p>{selectedOrder.delivery_address.city}, {selectedOrder.delivery_address.state} - {selectedOrder.delivery_address.postal_code}</p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500 italic">No delivery address provided.</p>
                                )}
                            </div>

                            {/* Order Items */}
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-100 dark:border-gray-700 pb-2 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                                    Items Ordered
                                </h4>
                                <div className="space-y-4">
                                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                                        selectedOrder.items.map(item => (
                                            <div key={item.id} className="flex justify-between items-center py-2">
                                                <div className="flex items-start gap-3">
                                                    <span className="font-bold text-gray-900 dark:text-white mt-1 w-6 h-6 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded text-xs">{item.quantity}x</span>
                                                    <div>
                                                        <p className="font-medium text-gray-800 dark:text-gray-200">{item.item_name}</p>
                                                        <p className="text-xs text-gray-500">₹{item.price_per_unit} each</p>
                                                    </div>
                                                </div>
                                                <span className="font-bold text-gray-900 dark:text-white">₹{(item.quantity * item.price_per_unit).toFixed(2)}</span>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500 py-2">Items detail currently unavailable in API.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Total Footer */}
                        <div className="p-6 bg-gray-50 dark:bg-gray-800/80 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <span className="text-lg font-bold text-gray-700 dark:text-gray-300">Total Bill</span>
                            <span className="text-2xl font-black text-gray-900 dark:text-white">₹{selectedOrder.bill?.total_amount || '0.00'}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerDashboard;

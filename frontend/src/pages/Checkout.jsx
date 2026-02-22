import React, { useContext, useState, useEffect } from 'react';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Checkout = () => {
    const { cart, fetchCart, updateCartItemQuantity, removeCartItem } = useContext(CartContext);
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();

    const [couponCode, setCouponCode] = useState('');
    const [walletBalance, setWalletBalance] = useState(0);
    const [useWallet, setUseWallet] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cod');
    const [specialInstructions, setSpecialInstructions] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');

    // Delivery Address States
    const [addresses, setAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] = useState('');
    const [isFetchingAddresses, setIsFetchingAddresses] = useState(true);

    const [suggestedProducts, setSuggestedProducts] = useState([]);
    const { addToCart } = useContext(CartContext);

    useEffect(() => {
        const fetchWallet = async () => {
            try {
                const res = await api.get('/users/wallet/');
                setWalletBalance(res.data.coins);
            } catch (err) {
                console.error("Failed to load wallet", err);
            }
        };
        const fetchAddresses = async () => {
            try {
                const res = await api.get('/users/addresses/');
                setAddresses(res.data);
                if (res.data.length > 0) {
                    const defaultAddress = res.data.find(a => a.is_default);
                    setSelectedAddressId(defaultAddress ? defaultAddress.id : res.data[0].id);
                }
            } catch (err) {
                console.error("Failed to load addresses", err);
            } finally {
                setIsFetchingAddresses(false);
            }
        };

        fetchWallet();
        fetchAddresses();
        fetchCart();
    }, []);

    // Re-run suggestions whenever the cart changes
    useEffect(() => {
        if (cart) {
            const updateSuggestions = async () => {
                try {
                    const res = await api.get('/products/list/');
                    const allProducts = res.data;

                    const hasFood = cart.items.some(item =>
                        ['pizza', 'burger', 'pasta', 'bowl'].some(keyword =>
                            item.product_details?.category_name?.toLowerCase().includes(keyword) ||
                            item.product_details?.name?.toLowerCase().includes(keyword)
                        )
                    );

                    const hasDrinks = cart.items.some(item =>
                        ['drink', 'beverage', 'cola'].some(keyword =>
                            item.product_details?.category_name?.toLowerCase().includes(keyword) ||
                            item.product_details?.name?.toLowerCase().includes(keyword)
                        )
                    );

                    let suggestions = [];
                    if (hasFood && !hasDrinks) {
                        suggestions = allProducts.filter(p =>
                            p.name.toLowerCase().includes('drink') ||
                            p.name.toLowerCase().includes('cola') ||
                            p.category_name?.toLowerCase().includes('beverage')
                        );
                    } else if (hasDrinks && !hasFood) {
                        suggestions = allProducts.filter(p =>
                            !p.name.toLowerCase().includes('drink') &&
                            !p.name.toLowerCase().includes('cola')
                        );
                    }

                    if (suggestions.length > 0) {
                        setSuggestedProducts(suggestions.slice(0, 4));
                    } else {
                        setSuggestedProducts(allProducts.slice(0, 4));
                    }
                } catch (err) {
                    console.error("Failed to update suggestions", err);
                }
            };
            updateSuggestions();
        }
    }, [cart]);
    const calculateSubtotal = () => {
        if (!cart || !cart.items) return 0;
        return cart.items.reduce((sum, item) => sum + parseFloat(item.total_price), 0);
    };

    if (!user) {
        return <div className="min-h-screen flex flex-col items-center justify-center text-xl text-gray-500">Please log in to access your checkout.</div>;
    }

    const handleApplyCoupon = async (e) => {
        e.preventDefault();
        // Since the user is updating the cart with a coupon, we'd need a backend endpoint for this in a real scenario
        // For now, let's assume we patch the cart. Actually our backend needs to know about the coupon.
        alert("Coupon logic needs a specific backend apply endpoint. Mocking for now.");
    };

    const handleCheckout = async (e) => {
        e.preventDefault();
        setIsProcessing(true);
        setError('');

        try {
            if (!selectedAddressId) {
                setError("Please select a delivery address.");
                setIsProcessing(false);
                return;
            }

            const payload = {
                payment_method: paymentMethod,
                address_id: selectedAddressId,
                special_instructions: specialInstructions
            };

            const response = await api.post('/orders/cart/checkout/', payload);
            const orderId = response.data.id;

            if (paymentMethod === 'razorpay') {
                // Here we would normally initialize the Razorpay SDK
                alert("Redirecting to Razorpay secure checkout...");
                // Mock success
                await fetchCart();
                navigate('/customer');
            } else {
                alert("Order placed successfully with Cash on Delivery!");
                await fetchCart();
                navigate('/customer');
            }
        } catch (err) {
            setError(err.response?.data?.error || "Failed to place order.");
        } finally {
            setIsProcessing(false);
        }
    };

    if (!cart || cart.items.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
                <svg className="w-24 h-24 text-gray-400 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                <h2 className="text-3xl font-bold mb-4 text-gray-800">Your Cart is Empty</h2>
                <p className="text-lg text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
                <button onClick={() => navigate('/menu')} className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white rounded-full font-bold shadow-lg transition transform hover:-translate-y-1">
                    Explore Menu
                </button>
            </div>
        );
    }

    const subtotal = calculateSubtotal();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">

                {/* Cart Summary */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Order Summary</h2>
                        <div className="space-y-4">
                            {cart.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center py-4 border-b border-gray-100 dark:border-gray-700 last:border-0 last:pb-0">
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-lg text-gray-800 dark:text-gray-200">{item.product_details?.name || 'Item'}</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Total: ₹{item.total_price}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
                                            <button
                                                onClick={() => updateCartItemQuantity(item.id, 'dec')}
                                                className="px-3 py-1 text-red-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-bold"
                                            >-</button>
                                            <span className="px-3 py-1 text-sm font-bold text-gray-900 dark:text-gray-100 border-x border-gray-200 dark:border-gray-600 min-w-[2.5rem] text-center">{item.quantity}</span>
                                            <button
                                                onClick={() => updateCartItemQuantity(item.id, 'inc')}
                                                className="px-3 py-1 text-red-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-bold"
                                            >+</button>
                                        </div>
                                        <button
                                            onClick={() => removeCartItem(item.id)}
                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                                            title="Remove Item"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Business Suggestions Slider */}
                    {suggestedProducts.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                                <span className="text-xl">✨</span> Suggested For You
                            </h2>
                            <div className="flex gap-4 overflow-x-auto pb-4 pt-2 -mx-2 px-2 snap-x scrollbar-hide">
                                {suggestedProducts.map(product => {
                                    // Don't suggest items already in cart
                                    if (cart?.items?.find(i => i.product_details?.id === product.id)) return null;

                                    return (
                                        <div key={product.id} className="min-w-[180px] sm:min-w-[220px] bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 rounded-xl p-3 snap-center flex flex-col justify-between hover:shadow-md transition-shadow">
                                            <div>
                                                <div className="h-24 sm:h-32 mb-3 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-600">
                                                    {product.images && product.images.length > 0 ? (
                                                        <img
                                                            src={product.images[0].image.startsWith('http') ? product.images[0].image : `http://localhost:8000${product.images[0].image}`}
                                                            alt={product.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                                                    )}
                                                </div>
                                                <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-sm line-clamp-1">{product.name}</h4>
                                                <p className="text-xs text-gray-500 line-clamp-2 mt-1 mb-2">{product.description}</p>
                                            </div>
                                            <div className="flex items-center justify-between mt-auto">
                                                <span className="font-bold text-gray-900 dark:text-white text-sm">₹{product.price}</span>
                                                <button
                                                    onClick={() => addToCart(product.id, 1)}
                                                    className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 rounded-full text-xs font-bold transition-colors"
                                                >
                                                    + Add
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <h2 className="text-xl font-bold mb-6 text-gray-900 dark:text-white flex items-center gap-2">
                            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                            Delivery Address
                        </h2>
                        {isFetchingAddresses ? (
                            <p className="text-gray-500">Loading addresses...</p>
                        ) : addresses.length === 0 ? (
                            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 p-4 rounded-xl text-orange-800 dark:text-orange-400">
                                <p className="mb-3 font-medium">You don't have any addresses saved yet.</p>
                                <button onClick={() => navigate('/customer')} className="text-sm bg-orange-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-orange-600 transition-colors">
                                    Add Address in Profile
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {addresses.map(addr => (
                                    <label key={addr.id} className={`relative flex cursor-pointer rounded-xl border-2 p-4 transition-colors ${selectedAddressId === addr.id ? 'border-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                                        <input
                                            type="radio"
                                            name="address"
                                            value={addr.id}
                                            checked={selectedAddressId === addr.id}
                                            onChange={() => setSelectedAddressId(addr.id)}
                                            className="sr-only"
                                        />
                                        <div className="flex w-full flex-col">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-bold text-gray-900 dark:text-white">{addr.is_default ? 'Default Address' : `Address #${addr.id}`}</span>
                                                {selectedAddressId === addr.id && <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>}
                                            </div>
                                            <span className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{addr.street}</span>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">{addr.city}, {addr.state} - {addr.postal_code}</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Apply Offers</h2>
                        <div className="flex gap-4">
                            <input
                                type="text"
                                value={couponCode}
                                onChange={(e) => setCouponCode(e.target.value)}
                                placeholder="Enter coupon code (e.g., WELCOME50)"
                                className="flex-1 rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 dark:text-white p-3 shadow-sm focus:border-red-500 focus:ring-red-500 outline-none"
                            />
                            <button onClick={handleApplyCoupon} className="px-6 py-3 bg-gray-900 dark:bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800 dark:hover:bg-gray-600 transition">
                                Apply
                            </button>
                        </div>
                    </div>
                </div>

                {/* Final Bill Box */}
                <div className="md:col-span-1">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-gray-100 dark:border-gray-700 sticky top-6">
                        <h2 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">Bill Details</h2>

                        <div className="space-y-3 pb-6 border-b border-gray-200 dark:border-gray-700 text-sm">
                            <div className="flex justify-between text-gray-600 dark:text-gray-400">
                                <span>Subtotal</span>
                                <span className="font-semibold text-gray-900 dark:text-white">₹{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-green-600 font-medium">
                                <span>Item Discount</span>
                                <span>- ₹0.00</span>
                            </div>
                            <div className="flex justify-between text-gray-600 dark:text-gray-400">
                                <span>Platform Fee</span>
                                <span className="font-semibold text-gray-900 dark:text-white">₹2.00</span>
                            </div>
                        </div>

                        <div className="py-6 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 -mx-6 px-6 border-b border-gray-200 dark:border-gray-700">
                            <span className="text-lg font-bold text-gray-900 dark:text-white">To Pay</span>
                            <span className="text-2xl font-black text-gray-900 dark:text-white">₹{(subtotal + 2).toFixed(2)}</span>
                        </div>

                        <form onSubmit={handleCheckout} className="mt-6 space-y-6">
                            {error && <div className="text-red-500 text-sm font-semibold">{error}</div>}

                            {walletBalance > 0 && (
                                <label className="flex items-center space-x-3 cursor-pointer p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-700/50">
                                    <input type="checkbox" checked={useWallet} onChange={() => setUseWallet(!useWallet)} className="form-checkbox h-5 w-5 text-yellow-600 rounded" />
                                    <span className="text-yellow-800 dark:text-yellow-500 font-medium text-sm flex-1">Use Wallet Coins (Bal: {walletBalance})</span>
                                </label>
                            )}

                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Cooking Instructions</h3>
                                <textarea
                                    rows="2"
                                    placeholder="E.g. Make it spicy, no onions..."
                                    value={specialInstructions}
                                    onChange={(e) => setSpecialInstructions(e.target.value)}
                                    className="w-full rounded-lg border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3 text-sm resize-none focus:border-red-500 focus:ring-red-500 outline-none transition-colors"
                                ></textarea>
                            </div>

                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Payment Method</h3>
                                <div className="space-y-2">
                                    <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${paymentMethod === 'razorpay' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                                        <input type="radio" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={(e) => setPaymentMethod(e.value)} className="form-radio text-blue-500 h-5 w-5 mr-3" />
                                        <div className="flex-1">
                                            <span className="block font-semibold text-gray-900 dark:text-white">Online Payment</span>
                                            <span className="block text-xs text-gray-500">Razorpay Secure Checkout</span>
                                        </div>
                                    </label>
                                    <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${paymentMethod === 'cod' ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                                        <input type="radio" value="cod" checked={paymentMethod === 'cod'} onChange={(e) => setPaymentMethod(e.target.value)} className="form-radio text-green-500 h-5 w-5 mr-3" />
                                        <div className="flex-1">
                                            <span className="block font-semibold text-gray-900 dark:text-white">Cash on Delivery</span>
                                            <span className="block text-xs text-gray-500">Pay verbally or in cash</span>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isProcessing || (!selectedAddressId && addresses.length > 0)}
                                className={`w-full py-4 text-white font-bold rounded-xl shadow-lg transition-transform transform ${(isProcessing || (!selectedAddressId && addresses.length > 0)) ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600 hover:-translate-y-1 active:scale-95'}`}
                            >
                                {isProcessing ? 'Processing Securely...' : (!selectedAddressId && addresses.length > 0) ? 'Select an Address' : `Pay ₹${(subtotal + 2).toFixed(2)}`}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;

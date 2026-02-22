import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const Home = () => {
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const { user } = useContext(AuthContext);

    useEffect(() => {
        const fetchFeatured = async () => {
            try {
                const res = await api.get('/products/products/');
                // Just grab the first 8 products for the Home page
                setFeaturedProducts(res.data.slice(0, 8));
            } catch (err) {
                console.error("Failed to fetch featured products:", err);
            }
        };
        fetchFeatured();
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300">
            {/* Hero Section */}
            <header className="relative w-full h-[600px] flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <img
                        src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80"
                        alt="Delicious food spread"
                        className="w-full h-full object-cover filter brightness-50 dark:brightness-40"
                    />
                </div>

                <div className="relative z-10 text-center px-4 max-w-4xl">
                    <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-6 drop-shadow-lg">
                        Discover the Best Food & Drinks
                    </h1>
                    <p className="text-xl md:text-2xl text-gray-200 font-light mb-10 drop-shadow-md">
                        Order instantly via Web, WhatsApp, or Voice. Powered by AI.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link to="/menu" className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-full text-lg font-bold shadow-xl transition-all transform hover:scale-105 active:scale-95 w-full sm:w-auto">
                            Browse Menu
                        </Link>
                        {!user ? (
                            <Link to="/login" className="px-8 py-4 bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/50 text-white rounded-full text-lg font-bold shadow-lg transition-all w-full sm:w-auto">
                                Sign In / Register
                            </Link>
                        ) : (
                            <Link to={user.role === 'admin' ? '/admin' : '/customer'} className="px-8 py-4 bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/50 text-white rounded-full text-lg font-bold shadow-lg transition-all w-full sm:w-auto">
                                Go to Profile
                            </Link>
                        )}
                    </div>
                </div>

                {/* Decorative Bottom Wave */}
                <div className="absolute bottom-0 w-full overflow-hidden leading-none">
                    <svg className="relative block w-full h-12 text-gray-50 dark:text-gray-900" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
                        <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C50.21,80.1,123.6,83,190.6,80.25,235.15,78.36,279.7,68.45,321.39,56.44Z" fill="currentColor"></path>
                    </svg>
                </div>
            </header>

            {/* Quick Categories */}
            <section className="max-w-7xl mx-auto py-16 px-4">
                <div className="flex justify-between items-end mb-8">
                    <h2 className="text-3xl font-bold">Top Categories</h2>
                    <Link to="/menu" className="text-red-500 font-semibold hover:underline">See all</Link>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                        { name: 'Gourmet Pizzas', img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80' },
                        { name: 'Juicy Burgers', img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
                        { name: 'Fresh Pastas', img: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80' },
                        { name: 'Healthy Bowls', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
                    ].map((cat, idx) => (
                        <Link to="/menu" key={idx} className="group relative rounded-2xl overflow-hidden shadow-md cursor-pointer aspect-square transform transition-all hover:-translate-y-2 hover:shadow-2xl">
                            <img src={cat.img} alt={cat.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end justify-center p-6">
                                <h3 className="text-white font-bold text-xl text-center group-hover:text-red-400 transition-colors">{cat.name}</h3>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Featured Dishes (Live Data) */}
            <section className="max-w-7xl mx-auto py-8 px-4">
                <div className="flex justify-between items-end mb-8">
                    <h2 className="text-3xl font-bold">Featured Dishes</h2>
                    <Link to="/menu" className="text-red-500 font-semibold hover:underline">View Full Menu</Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {featuredProducts.map(product => (
                        <div key={product.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-xl transition-shadow flex flex-col group">
                            <div className="relative h-48 overflow-hidden">
                                {product.images && product.images.length > 0 ? (
                                    <img src={product.images[0].image} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                ) : (
                                    <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-400">No Image</div>
                                )}
                                <div className="absolute top-3 right-3 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                                    {product.is_vegetarian ? <span className="text-green-600">● Veg</span> : <span className="text-red-600">▲ Non-Veg</span>}
                                </div>
                            </div>
                            <div className="p-5 flex flex-col flex-grow">
                                <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2 line-clamp-1">{product.name}</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-4 flex-grow">{product.description}</p>
                                <div className="flex items-center justify-between mt-auto">
                                    <span className="text-xl font-bold text-gray-900 dark:text-white">₹{product.price}</span>
                                    <Link to={`/product/${product.id}`} className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-500 hover:text-white dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-500 dark:hover:text-white rounded-lg font-bold transition-colors">
                                        View
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Promotional Banner */}
            <section className="max-w-7xl mx-auto py-8 px-4">
                <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-3xl p-8 md:p-12 shadow-2xl text-white flex flex-col md:flex-row items-center justify-between relative overflow-hidden">
                    <div className="absolute top-0 right-0 -mt-10 -mr-10 opacity-20 transform rotate-12">
                        <svg width="200" height="200" viewBox="0 0 24 24" fill="currentColor"><path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z" /></svg>
                    </div>
                    <div className="relative z-10 md:w-2/3 mb-6 md:mb-0">
                        <span className="bg-white text-red-600 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase mb-4 inline-block">App Exclusive</span>
                        <h2 className="text-4xl font-extrabold mb-4">Get 50% OFF your first order!</h2>
                        <p className="text-lg opacity-90 mb-6 max-w-lg">Sign up today and use code <strong>WELCOME50</strong> at checkout to enjoy massive savings on our premium menu.</p>
                        <Link to="/login" className="inline-block px-6 py-3 bg-gray-900 text-white rounded-full font-bold hover:bg-gray-800 transition shadow-lg">Claim Offer Now</Link>
                    </div>
                    <div className="relative z-10 md:w-1/3 flex justify-center">
                        <img src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80" alt="Delicious burger" className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-full shadow-2xl border-4 border-white/20 transform -rotate-6" />
                    </div>
                </div>
            </section>

            {/* Omnichannel Feature Highlight */}
            <section className="bg-white dark:bg-gray-800 py-20 mt-12 border-t border-gray-100 dark:border-gray-700">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <h2 className="text-3xl font-bold mb-12">Order However You Want</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-green-500 transition-colors">
                            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl shadow-sm">
                                💬
                            </div>
                            <h3 className="text-xl font-bold mb-3">WhatsApp</h3>
                            <p className="text-gray-500 dark:text-gray-400">Just text our AI Agent your order clearly. It parses products intuitively.</p>
                        </div>
                        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-red-500 transition-colors">
                            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl shadow-sm">
                                🌐
                            </div>
                            <h3 className="text-xl font-bold mb-3">Web Portal</h3>
                            <p className="text-gray-500 dark:text-gray-400">Browse visually, use coupons, and checkout securely via Razorpay.</p>
                        </div>
                        <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-blue-500 transition-colors">
                            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl shadow-sm">
                                📞
                            </div>
                            <h3 className="text-xl font-bold mb-3">Phone Call</h3>
                            <p className="text-gray-500 dark:text-gray-400">Speak naturally in English, Hindi or Odia and our bot takes your order automatically.</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;

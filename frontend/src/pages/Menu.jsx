import React, { useState, useEffect, useContext } from 'react';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const Menu = () => {
    const { addToCart, updateCartItemQuantity, removeCartItem, cart } = useContext(CartContext);
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [filterVegOnly, setFilterVegOnly] = useState(false);
    const [selectedCategories, setSelectedCategories] = useState([]); // Now an array for multi-select
    const [sortBy, setSortBy] = useState('recommended'); // recommended, price_asc, price_desc
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    // Customization states
    const [isCustomizationModalOpen, setIsCustomizationModalOpen] = useState(false);
    const [activeCustomizationProduct, setActiveCustomizationProduct] = useState(null);
    const [selectedCustomizations, setSelectedCustomizations] = useState({});

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await api.get('/products/categories/');
            setCategories(res.data);
            // No longer setting an activeCategory, as it's multi-select now
        } catch (err) {
            console.error("Failed to fetch menu categories", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = (productId) => {
        addToCart(productId, 1);
    };

    const handleCategoryToggle = (categoryId) => {
        setSelectedCategories(prev =>
            prev.includes(categoryId)
                ? prev.filter(id => id !== categoryId)
                : [...prev, categoryId]
        );
    };

    const handleCustomizationSelection = (category, optionName, isMulti = false) => {
        setSelectedCustomizations(prev => {
            const currentCatSelection = prev[category] || [];
            if (isMulti) {
                return {
                    ...prev,
                    [category]: currentCatSelection.includes(optionName)
                        ? currentCatSelection.filter(item => item !== optionName)
                        : [...currentCatSelection, optionName]
                };
            } else {
                return { ...prev, [category]: [optionName] }; // Radio buttons
            }
        });
    };

    const confirmCustomizationsAndAddToCart = () => {
        if (!activeCustomizationProduct) return;
        addToCart(activeCustomizationProduct.id, activeCustomizationProduct.min_quantity || 1, selectedCustomizations);

        setIsCustomizationModalOpen(false);
        setActiveCustomizationProduct(null);
        setSelectedCustomizations({});
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center dark:bg-gray-900 text-white">Loading Menu...</div>;
    }

    // No longer using currentCat as activeCategory is removed
    // const currentCat = categories.find(c => c.id === activeCategory);

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen flex flex-col md:flex-row transition-colors relative">

            {/* Mobile Filter Toggle */}
            <div className="md:hidden bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 sticky top-[64px] z-30 flex justify-between items-center shadow-sm">
                <div className="relative flex-1 mr-4">
                    <input
                        type="text"
                        placeholder="Search dishes..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="pl-10 pr-4 py-2 border rounded-full bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 w-full focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all outline-none"
                    />
                    <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                </div>
                <button
                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                    className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg font-bold"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
                    Filters
                </button>
            </div>

            {/* Filter Sidebar */}
            <aside className={`w-full md:w-64 lg:w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-shrink-0 flex flex-col ${showMobileFilters ? 'block' : 'hidden md:flex'} md:h-[calc(100vh-4rem)] md:sticky top-16`}>
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                        <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path></svg>
                        Filters
                    </h2>
                    {(selectedCategories.length > 0 || filterVegOnly || sortBy !== 'recommended') && (
                        <button
                            onClick={() => { setSelectedCategories([]); setFilterVegOnly(false); setSortBy('recommended'); setShowMobileFilters(false); }}
                            className="text-sm text-red-500 hover:text-red-700 font-semibold"
                        >Clear All</button>
                    )}
                </div>

                <div className="p-6 space-y-8 overflow-y-auto">
                    {/* Diet Toggle */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Dietary Preference</h3>
                        <label className="flex items-center justify-between cursor-pointer group bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-transparent hover:border-green-200 dark:hover:border-green-900 transition-colors">
                            <span className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                <span className="bg-green-100 text-green-700 p-1 rounded shadow-sm"><svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-3.5-8L10 6l3.5 4H11v3H9v-3H6.5z" clipRule="evenodd" /></svg></span>
                                Veg Only
                            </span>
                            <div className={`w-12 h-6 rounded-full relative transition-colors ${filterVegOnly ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${filterVegOnly ? 'left-7' : 'left-1'}`}></div>
                            </div>
                            <input type="checkbox" checked={filterVegOnly} onChange={() => setFilterVegOnly(!filterVegOnly)} className="hidden" />
                        </label>
                    </div>

                    {/* Sorting */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Sort By</h3>
                        <div className="space-y-2">
                            {[
                                { id: 'recommended', label: 'Recommended' },
                                { id: 'price_asc', label: 'Price: Low to High' },
                                { id: 'price_desc', label: 'Price: High to Low' }
                            ].map(option => (
                                <label key={option.id} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                    <input
                                        type="radio"
                                        name="sort"
                                        value={option.id}
                                        checked={sortBy === option.id}
                                        onChange={() => setSortBy(option.id)}
                                        className="text-red-500 focus:ring-red-500 w-4 h-4"
                                    />
                                    <span className="text-gray-700 dark:text-gray-300 font-medium">{option.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Categories (Multi-select) */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Categories</h3>
                        <div className="space-y-2">
                            {categories.map(cat => (
                                <label
                                    key={cat.id}
                                    className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedCategories.includes(cat.id)}
                                            onChange={() => handleCategoryToggle(cat.id)}
                                            className="rounded text-red-500 focus:ring-red-500 w-4 h-4"
                                        />
                                        <span className="text-gray-700 dark:text-gray-300 font-medium">{cat.name}</span>
                                    </div>
                                    <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">{cat.products.length}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content Products */}
            <main className="flex-1 p-4 md:p-8 md:overflow-y-auto">
                <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-gray-200 dark:border-gray-700 pb-4 gap-4">
                    <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search dishes..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="pl-10 pr-4 py-2 border rounded-full bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 w-full md:w-64 focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all outline-none"
                            />
                            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-500 px-4 py-2 rounded-full border border-green-200 dark:border-green-800 font-medium transition-colors hover:bg-green-100 dark:hover:bg-green-900/40">
                            <div className={`w-10 h-6 bg-gray-200 dark:bg-gray-700 rounded-full relative transition-colors ${filterVegOnly ? 'bg-green-500 dark:bg-green-600' : ''}`}>
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${filterVegOnly ? 'left-5' : 'left-1'}`}></div>
                            </div>
                            <span className="text-sm">Veg Only</span>
                            <input type="checkbox" checked={filterVegOnly} onChange={() => setFilterVegOnly(!filterVegOnly)} className="hidden" />
                        </label>
                    </div>
                </div>

                {(() => {
                    // Combine all products if 'All Categories' is selected
                    let baseProducts = [];
                    if (selectedCategories.length === 0) {
                        baseProducts = categories.flatMap(c => c.products);
                    } else {
                        baseProducts = categories
                            .filter(c => selectedCategories.includes(c.id))
                            .flatMap(c => c.products);
                    }

                    // Apply active filters
                    const filteredProducts = baseProducts.filter(p => {
                        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.description.toLowerCase().includes(searchQuery.toLowerCase());
                        const matchesVeg = filterVegOnly ? p.is_veg === true : true;
                        return matchesSearch && matchesVeg;
                    });

                    if (filteredProducts.length === 0) {
                        return (
                            <div className="text-center py-20 text-gray-400 flex flex-col items-center">
                                <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                                <p className="text-xl">No items match your filters in this category.</p>
                                {(searchQuery || filterVegOnly) && (
                                    <button onClick={() => { setSearchQuery(''); setFilterVegOnly(false); }} className="mt-4 text-red-500 font-semibold hover:underline">
                                        Clear Filters
                                    </button>
                                )}
                            </div>
                        );
                    }

                    return (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredProducts.map(product => {
                                const cartItem = cart?.items?.find(item => item.product_details?.id === product.id);

                                return (
                                    <div key={product.id} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700 group flex flex-col relative">
                                        <Link to={`/product/${product.id}`} className="block relative h-48 w-full overflow-hidden bg-gray-100 dark:bg-gray-700">
                                            {product.images && product.images.length > 0 ? (
                                                <img
                                                    src={product.images[0].image.startsWith('http') ? product.images[0].image : `http://localhost:8000${product.images[0].image}`}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center w-full h-full text-gray-400">
                                                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                                </div>
                                            )}
                                            {product.is_veg ? (
                                                <span className="absolute top-3 right-3 bg-white p-1 rounded-md shadow flex items-center border border-green-500"><div className="w-3 h-3 rounded-full bg-green-500"></div></span>
                                            ) : (
                                                <span className="absolute top-3 right-3 bg-white p-1 rounded-md shadow flex items-center border border-red-500"><div className="w-3 h-3 rounded-full bg-red-500"></div></span>
                                            )}
                                            {!product.is_available && (
                                                <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 backdrop-blur-[2px] flex items-center justify-center z-10 transition-all">
                                                    <span className="bg-red-500 text-white font-bold tracking-wider uppercase px-4 py-2 rounded-lg shadow-lg rotate-[-10deg] border-2 border-red-100">
                                                        Out of Stock
                                                    </span>
                                                </div>
                                            )}
                                        </Link>

                                        <div className="p-5 flex flex-col flex-1 transform translate-y-0 pb-16">
                                            <Link to={`/product/${product.id}`} className="block">
                                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1 hover:text-red-500 transition-colors">{product.name}</h3>
                                                <p className="text-gray-500 dark:text-gray-400 text-sm mb-4 line-clamp-2 leading-relaxed">{product.description}</p>
                                            </Link>

                                            <div className="mt-auto flex justify-between items-center opacity-100 transition-opacity duration-300">
                                                <span className="text-xl font-black text-gray-900 dark:text-white">₹{product.price}</span>
                                            </div>
                                        </div>

                                        {/* Persistent Cart Controls at Bottom */}
                                        <div className="absolute bottom-4 left-5 right-5 flex justify-end">
                                            {!product.is_available ? (
                                                <button disabled className="bg-gray-100 text-gray-400 dark:bg-gray-800 dark:border-gray-700 font-bold py-2 px-6 rounded-lg shadow-sm border border-gray-200 cursor-not-allowed text-sm">
                                                    Unavailable
                                                </button>
                                            ) : cartItem ? (
                                                <div className="flex items-center bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-900/50 shadow-sm overflow-hidden h-10">
                                                    <button
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            const min_qty = product.min_quantity || 1;
                                                            if (cartItem.quantity > min_qty) {
                                                                updateCartItemQuantity(cartItem.id, cartItem.quantity - 1);
                                                            } else {
                                                                removeCartItem(cartItem.id);
                                                            }
                                                        }}
                                                        className="w-10 h-full flex items-center justify-center text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors font-bold"
                                                    >-</button>
                                                    <span className="w-8 h-full flex items-center justify-center font-bold text-gray-900 dark:text-white border-l border-r border-red-100 dark:border-red-900/50 bg-white dark:bg-gray-800">
                                                        {cartItem.quantity}
                                                    </span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            updateCartItemQuantity(cartItem.id, cartItem.quantity + 1);
                                                        }}
                                                        className="w-10 h-full flex items-center justify-center text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors font-bold"
                                                    >+</button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (product.customizations && Object.keys(product.customizations).length > 0) {
                                                            setActiveCustomizationProduct(product);
                                                            // Auto-select first option for radio buttons
                                                            const initialSelections = {};
                                                            Object.entries(product.customizations).forEach(([cat, options]) => {
                                                                if (options.length > 0 && !cat.toLowerCase().includes('multiple')) {
                                                                    initialSelections[cat] = [options[0].name];
                                                                }
                                                            });
                                                            setSelectedCustomizations(initialSelections);
                                                            setIsCustomizationModalOpen(true);
                                                        } else {
                                                            handleAddToCart(product.id, product.min_quantity || 1);
                                                        }
                                                    }}
                                                    className="bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 font-bold py-2 px-6 rounded-lg shadow-sm transition-colors border border-red-100 dark:border-red-900/30 text-sm"
                                                >
                                                    + {product.customizations && Object.keys(product.customizations).length > 0 ? 'Customize' : 'Add'} {product.min_quantity > 1 ? `(Min ${product.min_quantity})` : ''}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    );
                })()}
            </main>

            {/* Floating Cart Button */}
            {cart && cart.items && cart.items.length > 0 && (
                <div className="fixed bottom-0 left-0 w-full bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] p-4 flex justify-between items-center z-50">
                    <div className="flex flex-col md:flex-row md:items-center md:gap-4 max-w-7xl mx-auto w-full px-4">
                        <div className="flex-1 mb-2 md:mb-0">
                            <h4 className="font-bold text-lg text-gray-900 dark:text-gray-100">{cart.items.reduce((s, i) => s + i.quantity, 0)} Items added</h4>
                            <p className="text-gray-500 dark:text-gray-400 font-medium">Subtotal: ₹{cart.items.reduce((s, i) => s + parseFloat(i.total_price), 0).toFixed(2)}</p>
                        </div>
                        <button
                            onClick={() => navigate('/checkout')}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 w-full md:w-auto"
                        >
                            Proceed to Checkout ➡️
                        </button>
                    </div>
                </div>
            )}

            {/* Customization Modal */}
            {isCustomizationModalOpen && activeCustomizationProduct && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-200 dark:border-gray-700 flex flex-col max-h-[90vh]">
                        <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/50">
                            <div>
                                <h3 className="text-xl font-bold dark:text-white">Customize {activeCustomizationProduct.name}</h3>
                                <p className="text-sm text-gray-500">Base Price: ₹{activeCustomizationProduct.price}</p>
                            </div>
                            <button
                                onClick={() => { setIsCustomizationModalOpen(false); setActiveCustomizationProduct(null); }}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-6">
                            {Object.entries(activeCustomizationProduct.customizations).map(([category, options]) => {
                                const isMulti = category.toLowerCase().includes('add-ons') || category.toLowerCase().includes('multiple');

                                return (
                                    <div key={category} className="border border-gray-100 dark:border-gray-700 rounded-xl p-4 bg-gray-50/30 dark:bg-gray-800/50">
                                        <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center justify-between">
                                            {category}
                                            <span className="text-xs font-normal text-gray-500 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                                                {isMulti ? 'Select multiple' : 'Select 1'}
                                            </span>
                                        </h4>
                                        <div className="space-y-3">
                                            {options.map((option, idx) => {
                                                const isSelected = selectedCustomizations[category]?.includes(option.name);

                                                return (
                                                    <label
                                                        key={idx}
                                                        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors border ${isSelected ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-red-300 dark:hover:border-red-700'}`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <input
                                                                type={isMulti ? "checkbox" : "radio"}
                                                                name={`customization-${category}`}
                                                                checked={isSelected || false}
                                                                onChange={() => handleCustomizationSelection(category, option.name, isMulti)}
                                                                className={`text-red-500 focus:ring-red-500 ${isMulti ? 'rounded' : ''}`}
                                                            />
                                                            <span className="font-medium text-gray-700 dark:text-gray-300">{option.name}</span>
                                                        </div>
                                                        {option.price > 0 && <span className="text-sm font-bold text-gray-900 dark:text-gray-400">+₹{option.price}</span>}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="p-5 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex justify-end">
                            <button
                                onClick={confirmCustomizationsAndAddToCart}
                                className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-xl w-full shadow-lg transition-transform transform active:scale-95 flex justify-center items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                                Add to Cart
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Menu;

import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import api from '../services/api';

const ProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useContext(CartContext);

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [mainImage, setMainImage] = useState(null);
    const [quantity, setQuantity] = useState(1);

    // Customization States
    const [selectedVariant, setSelectedVariant] = useState(null);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                // Since we don't have a direct /products/:id endpoint yet, fetch all and filter
                // In a real app we'd add the endpoint. Using categories list for now.
                const res = await api.get('/products/categories/');
                let foundProduct = null;
                for (const cat of res.data) {
                    const p = cat.products.find(p => p.id.toString() === id);
                    if (p) {
                        foundProduct = { ...p, categoryName: cat.name };
                        break;
                    }
                }

                if (foundProduct) {
                    setProduct(foundProduct);
                    if (foundProduct.images && foundProduct.images.length > 0) {
                        setMainImage(foundProduct.images[0].image);
                    }

                    // Parse Customizations (e.g. Plate Size)
                    if (foundProduct.customizations && foundProduct.customizations.variants) {
                        // Select first variant by default
                        setSelectedVariant(foundProduct.customizations.variants[0]);
                    }
                }
            } catch (err) {
                console.error("Error fetching product", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProduct();
    }, [id]);

    const handleAddToCart = () => {
        if (!product) return;

        // Use variant price if selected, otherwise base price
        const finalPrice = selectedVariant ? parseFloat(selectedVariant.price) : parseFloat(product.price);
        const cartItemName = selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name;

        addToCart(product.id, quantity);

        // Show brief success feedback, could enhance this later
        navigate('/menu');
    };

    if (loading) return (
        <div className="min-h-[80vh] flex justify-center items-center">
            <div className="w-16 h-16 border-4 border-red-200 border-t-red-500 rounded-full animate-spin"></div>
        </div>
    );

    if (!product) return (
        <div className="min-h-[80vh] flex flex-col justify-center items-center text-gray-500">
            <svg className="w-20 h-20 mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <h2 className="text-2xl font-bold">Product not found</h2>
            <button onClick={() => navigate('/menu')} className="mt-4 text-red-500 hover:underline">Return to Menu</button>
        </div>
    );

    const currentPrice = selectedVariant ? selectedVariant.price : product.price;

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen pt-4 pb-20 md:py-12 px-4 sm:px-6 lg:px-8 transition-colors">
            <div className="max-w-7xl mx-auto">
                <button onClick={() => navigate('/menu')} className="mb-6 flex items-center text-gray-500 hover:text-red-500 transition-colors font-medium">
                    <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                    Back to Menu
                </button>

                <div className="bg-white dark:bg-gray-800 rounded-3xl overflow-hidden shadow-lg border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row">

                    {/* Left: Media Carousel */}
                    <div className="md:w-1/2 p-4 md:p-8 flex flex-col">
                        <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-700 shadow-inner mb-4">
                            {mainImage ? (
                                <img src={`http://localhost:8000${mainImage}`} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                    <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                </div>
                            )}
                            <div className="absolute top-4 left-4 flex gap-2">
                                {product.is_veg ? (
                                    <span className="bg-green-100 text-green-700 p-1.5 rounded shadow-sm"><svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-3.5-8L10 6l3.5 4H11v3H9v-3H6.5z" clipRule="evenodd" /></svg></span>
                                ) : (
                                    <span className="bg-red-100 text-red-700 p-1.5 rounded shadow-sm"><svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="10" r="4" /></svg></span>
                                )}
                            </div>
                        </div>

                        {/* Thumbnails */}
                        {product.images && product.images.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                                {product.images.map((img, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setMainImage(img.image)}
                                        className={`w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${mainImage === img.image ? 'border-red-500 shadow-md ring-2 ring-red-200' : 'border-transparent opacity-70 hover:opacity-100'}`}
                                    >
                                        <img src={`http://localhost:8000${img.image}`} alt="Thumbnail" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right: Product Info & Actions */}
                    <div className="md:w-1/2 p-6 md:p-10 bg-gray-50 dark:bg-gray-800/50 flex flex-col justify-between">
                        <div>
                            <span className="text-sm font-bold tracking-wider text-red-500 uppercase mb-2 block">{product.categoryName}</span>
                            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white leading-tight mb-4">{product.name}</h1>
                            <p className="text-gray-600 dark:text-gray-300 text-lg leading-relaxed mb-6">{product.description}</p>

                            <div className="text-4xl font-black text-gray-900 dark:text-white mb-8">
                                ₹{currentPrice}
                            </div>

                            {/* Dynamic Variants (Half Plate / Full Plate) */}
                            {product.customizations && product.customizations.variants && (
                                <div className="mb-8">
                                    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3">Select Portion / Variant</h3>
                                    <div className="grid grid-cols-2 gap-3">
                                        {product.customizations.variants.map((variant, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setSelectedVariant(variant)}
                                                className={`py-3 px-4 rounded-xl border-2 font-bold text-center transition-all ${selectedVariant?.name === variant.name
                                                    ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                                                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                                                    }`}
                                            >
                                                {variant.name} <span className="block text-xs font-normal opacity-70">₹{variant.price}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Quantity Selector */}
                            <div className="mb-8">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3">Quantity</h3>
                                <div className="flex items-center bg-white dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 w-max overflow-hidden font-bold">
                                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-5 py-3 text-red-500 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">-</button>
                                    <span className="px-6 py-3 border-x border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white">{quantity}</span>
                                    <button onClick={() => setQuantity(quantity + 1)} className="px-5 py-3 text-red-500 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">+</button>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleAddToCart}
                            className="w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-red-500/30 transition-transform active:scale-95 flex justify-center items-center gap-2 mt-auto"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                            Add to Cart - ₹{(parseFloat(currentPrice) * quantity).toFixed(2)}
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default ProductDetail;

import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContext';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
    const { user } = useContext(AuthContext);
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user && user.role === 'customer') {
            fetchCart();
        }
    }, [user]);

    const fetchCart = async () => {
        setLoading(true);
        try {
            const res = await api.get('/orders/cart/');
            // The list method in CartViewSet returns the cart object directly, or an array if the viewset structure is standard. 
            // In our viewset, list returns the single user cart.
            if (Array.isArray(res.data)) {
                setCart(res.data[0] || null);
            } else {
                setCart(res.data);
            }
        } catch (err) {
            console.error("Failed to fetch cart:", err);
        } finally {
            setLoading(false);
        }
    };

    const addToCart = async (productId, quantity = 1, customizations = {}) => {
        if (!user) {
            alert("Please login to add items to cart.");
            return;
        }
        try {
            await api.post('/orders/cart-items/', {
                product_id: productId,
                quantity: quantity,
                selected_customizations: customizations
            });
            fetchCart(); // Refresh cart data
        } catch (err) {
            console.error("Failed to add to cart:", err);
        }
    };

    const clearCart = async () => {
        if (cart) {
            try {
                // If we need to clear everything, we delete all items
                await Promise.all(cart.items.map(item => api.delete(`/orders/cart-items/${item.id}/`)));
                fetchCart();
            } catch (err) {
                console.error("Failed to clear cart:", err);
            }
        }
    };

    const updateCartItemQuantity = async (itemId, type) => {
        if (!cart) return;

        const itemToUpdate = cart.items.find(i => i.id === itemId);
        if (!itemToUpdate) return;

        let newQuantity = itemToUpdate.quantity;
        if (type === 'inc') newQuantity += 1;
        if (type === 'dec') newQuantity -= 1;

        if (newQuantity < 1) {
            return removeCartItem(itemId);
        }

        try {
            await api.patch(`/orders/cart-items/${itemId}/`, { quantity: newQuantity });
            fetchCart();
        } catch (err) {
            console.error("Failed to update quantity:", err);
        }
    };

    const removeCartItem = async (itemId) => {
        try {
            await api.delete(`/orders/cart-items/${itemId}/`);
            fetchCart();
        } catch (err) {
            console.error("Failed to remove item:", err);
        }
    };

    return (
        <CartContext.Provider value={{ cart, loading, addToCart, fetchCart, clearCart, updateCartItemQuantity, removeCartItem }}>
            {children}
        </CartContext.Provider>
    );
};

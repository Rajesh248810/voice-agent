import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    return (
        <footer className="bg-gray-900 text-white pt-12 pb-24 md:pb-12 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center text-white font-bold text-xl">Z</div>
                            <span className="font-extrabold text-2xl tracking-tight">Zomato<span className="text-red-500">Clone</span></span>
                        </div>
                        <p className="text-gray-400 text-sm">
                            The best food delivery experience. Order in seconds, get it in minutes. Powered by Omni-Channel AI.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-bold text-lg mb-4">Quick Links</h4>
                        <ul className="space-y-2 text-sm text-gray-400">
                            <li><Link to="/" className="hover:text-red-500 transition-colors">Home</Link></li>
                            <li><Link to="/menu" className="hover:text-red-500 transition-colors">Menu</Link></li>
                            <li><Link to="/checkout" className="hover:text-red-500 transition-colors">Cart</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-bold text-lg mb-4">Legal</h4>
                        <ul className="space-y-2 text-sm text-gray-400">
                            <li><a href="#" className="hover:text-red-500 transition-colors">Terms of Service</a></li>
                            <li><a href="#" className="hover:text-red-500 transition-colors">Privacy Policy</a></li>
                            <li><a href="#" className="hover:text-red-500 transition-colors">Refund Policy</a></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-bold text-lg mb-4">Available on Channels</h4>
                        <p className="text-sm text-gray-400 mb-2">WhatsApp: +1 234 567 890</p>
                        <p className="text-sm text-gray-400">Phone: 1800-FOOD-BOT</p>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-gray-800 text-center text-sm text-gray-500">
                    &copy; {new Date().getFullYear()} ZomatoClone Agent. All rights reserved.
                </div>
            </div>
        </footer>
    );
};

export default Footer;

import React, { useState, useMemo } from 'react';
import { useUser } from '../context/UserContext';
import { Product } from '../types';
import { CloseIcon, ShoppingCartIcon, TrashIcon } from './icons';
import ProductCard from './ProductCard';

interface BoutiqueModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: Map<number, number>;
  onAddToCart: (productId: number) => void;
  updateCartQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  onCheckout: () => void;
}

const BoutiqueModal: React.FC<BoutiqueModalProps> = ({ isOpen, onClose, cart, onAddToCart, updateCartQuantity, removeFromCart, onCheckout }) => {
  const [view, setView] = useState<'products' | 'cart'>('products');
  const { products } = useUser();
  const visibleProducts = products.filter(p => !p.isDeleted);

  const cartItemCount = useMemo(() => Array.from(cart.values()).reduce((sum: number, qty: number) => sum + qty, 0), [cart]);

  const cartItems = useMemo(() => {
    return Array.from(cart.entries()).map(([productId, quantity]) => {
      const product = products.find(p => p.id === productId);
      return { product, quantity };
    }).filter(item => item.product);
  }, [cart, products]);

  const subtotal = useMemo(() => {
    return cartItems.reduce((sum: number, item) => sum + (item.product!.price * item.quantity), 0);
  }, [cartItems]);

  const taxAmount = subtotal * 0.05;
  const totalAmount = subtotal + taxAmount;
  
  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4" onClick={handleClose}>
      <div 
        className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl border border-violet-500/50 flex flex-col h-[90vh]"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="flex-shrink-0 flex justify-between items-center p-4 border-b border-violet-500/30">
          <h2 className="text-xl font-bold text-fuchsia-400">
            {view === 'products' ? 'بوتيك دكتور هوب' : 'سلة المشتريات'}
          </h2>
          <div className="flex items-center gap-x-4">
            <button 
              onClick={() => setView(v => v === 'products' ? 'cart' : 'products')} 
              className="relative p-2 rounded-full text-slate-200 hover:bg-white/20 transition-colors"
              aria-label="عرض السلة"
            >
              <ShoppingCartIcon className="w-6 h-6"/>
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-fuchsia-500 text-xs font-bold ring-2 ring-indigo-950">{cartItemCount}</span>
              )}
            </button>
            <button onClick={onClose} className="p-2 rounded-full text-slate-300 hover:bg-white/20" aria-label="إغلاق">
              <CloseIcon className="w-6 h-6" />
            </button>
          </div>
        </header>

        <div className="flex-grow overflow-y-auto p-6">
          {view === 'products' ? (
            visibleProducts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleProducts.map(product => (
                  <ProductCard key={product.id} product={product} onAddToCart={() => onAddToCart(product.id)} />
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-center text-slate-400">
                <p>البوتيك فارغ حالياً. ترقبوا منتجاتنا قريباً!</p>
              </div>
            )
          ) : ( // Cart View
            cartItems.length > 0 ? (
              <div className="space-y-4">
                {cartItems.map(({ product, quantity }) => (
                  <div key={product!.id} className="flex items-center gap-x-4 bg-black/20 p-3 rounded-lg">
                    <img src={product!.imageUrl} alt={product!.name} className="w-16 h-16 object-cover rounded-md flex-shrink-0" />
                    <div className="flex-grow min-w-0">
                      <p className="font-bold text-white text-sm">{product!.name}</p>
                      <p className="text-sm text-fuchsia-300">{product!.price.toFixed(2)} درهم</p>
                    </div>
                    <div className="flex items-center gap-x-2 flex-shrink-0">
                      <input type="number" value={quantity} onChange={(e) => updateCartQuantity(product!.id, parseInt(e.target.value) || 1)} min="1" className="w-16 p-1 bg-slate-700 border border-slate-600 rounded-md text-center" />
                      <button onClick={() => removeFromCart(product!.id)} className="p-2 rounded-full text-red-400 hover:bg-red-500/20"><TrashIcon className="w-5 h-5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-center text-slate-400">
                <p>سلة مشترياتك فارغة.</p>
              </div>
            )
          )}
        </div>

        {view === 'cart' && (
          <footer className="flex-shrink-0 p-4 border-t border-violet-500/30 space-y-3 bg-black/30">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-300"><p>المجموع الفرعي:</p><p>{subtotal.toFixed(2)} درهم</p></div>
              <div className="flex justify-between text-slate-300"><p>ضريبة القيمة المضافة (5%):</p><p>{taxAmount.toFixed(2)} درهم</p></div>
              <div className="flex justify-between text-white font-bold text-base"><p>الإجمالي:</p><p>{totalAmount.toFixed(2)} درهم</p></div>
            </div>
            <button 
              onClick={onCheckout}
              disabled={cartItems.length === 0}
              className="w-full bg-theme-gradient-btn text-white font-bold py-3 rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              الانتقال إلى الدفع
            </button>
          </footer>
        )}
      </div>
       <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default BoutiqueModal;
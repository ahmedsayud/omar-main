import React, { useMemo, useState } from 'react';
import { useUser } from '../context/UserContext';
import { CloseIcon, BanknotesIcon, CreditCardIcon, LockClosedIcon, VisaIcon, MastercardIcon } from './icons';
import { User } from '../types';

interface ProductCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: Map<number, number>;
  onConfirm: () => void; // For bank transfers
  onCardPaymentConfirm: () => void; // For successful card payments
  onRequestLogin: () => void;
  currentUser: User | null;
}

type PaymentMethod = 'CARD' | 'BANK_TRANSFER';

const ProductCheckoutModal: React.FC<ProductCheckoutModalProps> = ({ isOpen, onClose, cart, onConfirm, onCardPaymentConfirm, onRequestLogin, currentUser }) => {
  const { products, drhopeData } = useUser();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CARD');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardError, setCardError] = useState('');

  const cartItems = useMemo(() => {
    return Array.from(cart.entries()).map(([productId, quantity]) => {
      const product = products.find(p => p.id === productId);
      return { product, quantity };
    }).filter(item => item.product);
  }, [cart, products]);

  const subtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.product!.price * item.quantity), 0);
  }, [cartItems]);
  
  const taxAmount = subtotal * 0.05;
  const totalAmount = subtotal + taxAmount;

  if (!isOpen) return null;

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (cardExpiry.length > value.length && cardExpiry.includes(' / ')) {
      value = value.slice(0, 2);
    } else if (value.length > 2) {
      value = value.slice(0, 2) + ' / ' + value.slice(2, 4);
    }
    setCardExpiry(value);
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formattedValue = value.replace(/(.{4})/g, '$1 ').trim();
    setCardNumber(formattedValue);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCardError('');

    if (!currentUser) {
      onRequestLogin();
      return;
    }

    if (selectedMethod === 'BANK_TRANSFER') {
      onConfirm();
    } else if (selectedMethod === 'CARD') {
      if (!cardName.trim() || cardNumber.replace(/\s/g, '').length !== 16 || cardExpiry.length !== 7 || cardCvv.length < 3) {
        setCardError('يرجى ملء جميع بيانات البطاقة بشكل صحيح.');
        return;
      }
      setIsProcessing(true);
      setTimeout(() => {
        setIsProcessing(false);
        onCardPaymentConfirm();
      }, 1500);
    }
  };

  const methodButtonClass = (method: PaymentMethod) =>
    `flex-1 py-3 px-2 text-sm font-bold rounded-lg transition-all border-2 flex items-center justify-center gap-x-2 ${
        selectedMethod === method
        ? 'bg-fuchsia-500/20 border-fuchsia-500 text-white'
        : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:border-slate-400'
    }`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col max-h-[90vh]">
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0">
          <h2 className="text-xl font-bold">تأكيد الطلب والدفع</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-fuchsia-400 mb-2">ملخص الطلب</h3>
            <div className="space-y-2 bg-black/20 p-3 rounded-lg">
              {cartItems.map(({ product, quantity }) => (
                <div key={product!.id} className="flex justify-between items-center text-sm">
                  <p>{product!.name} <span className="text-slate-400">(x{quantity})</span></p>
                  <p className="font-semibold">{(product!.price * quantity).toFixed(2)} درهم</p>
                </div>
              ))}
              <div className="border-t border-slate-700 pt-2 space-y-1">
                <div className="flex justify-between text-sm text-slate-300"><p>المجموع الفرعي:</p><p>{subtotal.toFixed(2)} درهم</p></div>
                <div className="flex justify-between text-sm text-slate-300"><p>ضريبة القيمة المضافة (5%):</p><p>{taxAmount.toFixed(2)} درهم</p></div>
                <div className="flex justify-between font-bold text-base text-white"><p>الإجمالي للدفع:</p><p>{totalAmount.toFixed(2)} درهم</p></div>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="text-sm font-bold text-fuchsia-400 mb-3">اختر طريقة الدفع</h3>
            <div className="flex gap-3">
              <button type="button" onClick={() => setSelectedMethod('CARD')} className={methodButtonClass('CARD')}>
                <CreditCardIcon className="w-5 h-5"/> <span>بطاقة بنكية</span>
              </button>
              <button type="button" onClick={() => setSelectedMethod('BANK_TRANSFER')} className={methodButtonClass('BANK_TRANSFER')}>
                <BanknotesIcon className="w-5 h-5"/> <span>تحويل بنكي</span>
              </button>
            </div>
          </div>
          
          <div>
            {selectedMethod === 'CARD' ? (
              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">تفاصيل البطاقة</h3>
                  <div className="flex items-center gap-x-2"><VisaIcon className="w-10"/><MastercardIcon className="w-10"/></div>
                </div>
                <div>
                  <label className="text-xs text-slate-300 mb-1 block">رقم البطاقة</label>
                  <input type="tel" value={cardNumber} onChange={handleCardNumberChange} placeholder="0000 0000 0000 0000" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" maxLength={19} required={selectedMethod === 'CARD'}/>
                </div>
                <div>
                  <label className="text-xs text-slate-300 mb-1 block">الاسم على البطاقة</label>
                  <input type="text" value={cardName} onChange={e => setCardName(e.target.value)} placeholder="Full Name" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md" required={selectedMethod === 'CARD'}/>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-300 mb-1 block">تاريخ الانتهاء</label>
                    <input type="text" value={cardExpiry} onChange={handleExpiryChange} placeholder="MM / YY" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" required={selectedMethod === 'CARD'}/>
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 mb-1 block">CVV</label>
                    <input type="tel" value={cardCvv} onChange={e => setCardCvv(e.target.value.replace(/\D/g, ''))} placeholder="123" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" maxLength={4} required={selectedMethod === 'CARD'}/>
                  </div>
                </div>
                {cardError && <p className="text-sm text-red-400 text-center">{cardError}</p>}
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <h3 className="font-bold text-fuchsia-400">تفاصيل الحساب البنكي للتحويل</h3>
                <div className="bg-slate-800/50 p-4 rounded-lg space-y-2 text-right text-sm border border-slate-700">
                  <p><strong>اسم صاحب الحساب:</strong> {drhopeData.accountHolderName || 'غير متوفر'}</p>
                  <p><strong>اسم البنك:</strong> {drhopeData.bankName || 'غير متوفر'}</p>
                  <p><strong>رقم IBAN:</strong> <span dir="ltr" className="select-all">{drhopeData.ibanNumber || 'غير متوفر'}</span></p>
                  <p><strong>رقم الحساب:</strong> <span dir="ltr" className="select-all">{drhopeData.accountNumber || 'غير متوفر'}</span></p>
                  <p><strong>SWIFT:</strong> <span dir="ltr" className="select-all">{drhopeData.swiftCode || 'غير متوفر'}</span></p>
                </div>
                <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/30">
                  <p className="text-sm font-bold text-amber-300">ملاحظة هامة: بعد التحويل، يرجى إرسال صورة من إثبات التحويل إلى رقم الواتساب لتأكيد طلبك.</p>
                </div>
              </div>
            )}
          </div>
        </form>

        <footer className="p-6 pt-0 flex-shrink-0">
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isProcessing}
            className="w-full flex items-center justify-center gap-x-3 bg-theme-gradient-btn text-white font-bold py-3 rounded-lg transition-all disabled:opacity-50"
          >
            {isProcessing ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : (
              selectedMethod === 'CARD' ? (
                <><LockClosedIcon className="w-5 h-5"/><span>{currentUser ? `ادفع الآن ${totalAmount.toFixed(2)} درهم` : 'متابعة'}</span></>
              ) : (
                <span>{currentUser ? 'لقد قمت بالتحويل، تأكيد الطلب' : 'متابعة'}</span>
              )
            )}
          </button>
           {selectedMethod === 'CARD' && <p className="text-xs text-slate-500 mt-3 text-center">عمليات الدفع آمنة ومشفرة.</p>}
        </footer>
      </div>
    </div>
  );
};

export default ProductCheckoutModal;
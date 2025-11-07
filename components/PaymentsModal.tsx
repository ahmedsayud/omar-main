import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { CloseIcon, CreditCardIcon, LockClosedIcon, BanknotesIcon, VisaIcon, MastercardIcon } from './icons';
import { useUser } from '../context/UserContext';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCardPaymentSubmit: () => void;
  onBankPaymentSubmit: () => void;
  itemTitle: string;
  itemPackageName?: string;
  amount: number;
  currentUser: User | null;
  onRequestLogin: (method: 'CARD' | 'BANK_TRANSFER') => void;
  paymentType: 'workshop' | 'consultation' | 'gift';
}

type PaymentMethod = 'CARD' | 'BANK_TRANSFER';

const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, onCardPaymentSubmit, onBankPaymentSubmit, itemTitle, itemPackageName, amount, currentUser, onRequestLogin, paymentType }) => {
    const { drhopeData } = useUser();
    
    const paymentSettings = useMemo(() => ({
        cardPaymentsEnabled: drhopeData.paymentSettings?.cardPaymentsEnabled ?? true,
        bankTransfersEnabled: drhopeData.paymentSettings?.bankTransfersEnabled ?? true,
    }), [drhopeData]);

    if (paymentType === 'gift' && !paymentSettings.cardPaymentsEnabled) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
                <div className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col max-h-[90vh]">
                    <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0">
                        <h2 className="text-xl font-bold">إتمام عملية الدفع</h2>
                        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                    </header>
                    <div className="p-6 text-center">
                        <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/30">
                            <p className="font-bold text-red-300">خيار الإهداء غير متاح مؤقتاً.</p>
                            <p className="text-sm text-red-400">نعتذر عن الإزعاج. يرجى المحاولة لاحقاً.</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const initialMethod = useMemo(() => {
        if (paymentType === 'gift') return 'CARD';
        if (paymentSettings.cardPaymentsEnabled) return 'CARD';
        if (paymentSettings.bankTransfersEnabled) return 'BANK_TRANSFER';
        return null;
    }, [paymentSettings, paymentType]);

    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(initialMethod);
    const [cardName, setCardName] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [cardExpiry, setCardExpiry] = useState('');
    const [cardCvv, setCardCvv] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [cardError, setCardError] = useState('');

    if (!isOpen) return null;

    const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value.replace(/\D/g, ''); // Remove non-digits
        if (cardExpiry.length > value.length && cardExpiry.includes(' / ')) {
             value = value.slice(0, 2);
        }
        else if (value.length > 2) {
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
            // This is now a failsafe, as login is handled before this modal opens.
            if(selectedMethod) {
                onRequestLogin(selectedMethod);
            }
            return;
        }

        if (selectedMethod === 'BANK_TRANSFER') {
            onBankPaymentSubmit();
        } else if (selectedMethod === 'CARD') {
            if (!cardName.trim() || cardNumber.replace(/\s/g, '').length !== 16 || cardExpiry.length !== 7 || cardCvv.length < 3) {
                setCardError('يرجى ملء جميع بيانات البطاقة بشكل صحيح.');
                return;
            }
            
            setIsProcessing(true);
            setTimeout(() => {
                setIsProcessing(false);
                onCardPaymentSubmit();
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
                    <h2 className="text-xl font-bold">إتمام عملية الدفع</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                </header>
                
                <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
                    <div className="bg-black/20 p-4 rounded-lg">
                        <h3 className="text-sm font-bold text-fuchsia-400 mb-2">ملخص الطلب</h3>
                        <p className="font-bold text-lg">{itemTitle}</p>
                        {itemPackageName && <p className="text-sm text-slate-300">الباقة: {itemPackageName}</p>}
                        <div className="text-center mt-4 pt-4 border-t border-slate-700">
                            <p className="text-sm text-slate-400">المبلغ الإجمالي للدفع</p>
                            <p className="text-4xl font-bold text-fuchsia-400 my-2">{amount.toFixed(2)} <span className="text-2xl">درهم إماراتي</span></p>
                        </div>
                    </div>
                    
                    {paymentType !== 'gift' && (
                        <div>
                            <h3 className="text-sm font-bold text-fuchsia-400 mb-3">اختر طريقة الدفع</h3>
                            <div className="flex gap-3">
                                {paymentSettings.cardPaymentsEnabled && (
                                    <button type="button" onClick={() => setSelectedMethod('CARD')} className={methodButtonClass('CARD')}>
                                        <CreditCardIcon className="w-5 h-5"/> <span>بطاقة بنكية</span>
                                    </button>
                                )}
                                {paymentSettings.bankTransfersEnabled && (
                                    <button type="button" onClick={() => setSelectedMethod('BANK_TRANSFER')} className={methodButtonClass('BANK_TRANSFER')}>
                                        <BanknotesIcon className="w-5 h-5"/>
                                        <span>تحويل بنكي</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                    
                    {!paymentSettings.cardPaymentsEnabled && !paymentSettings.bankTransfersEnabled && paymentType !== 'gift' && (
                         <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/30 text-center">
                            <p className="font-bold text-red-300">طرق الدفع غير متاحة مؤقتاً.</p>
                            <p className="text-sm text-red-400">يرجى التواصل معنا عبر الواتساب لإتمام الاشتراك.</p>
                        </div>
                    )}


                    <div>
                        {selectedMethod === 'CARD' ? (
                           <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 space-y-4">
                               <div className="flex items-center justify-between">
                                 <h3 className="font-bold text-white">تفاصيل البطاقة</h3>
                                 <div className="flex items-center gap-x-2">
                                     <VisaIcon className="w-10"/>
                                     <MastercardIcon className="w-10"/>
                                 </div>
                               </div>
                               <div>
                                   <label className="text-xs text-slate-300 mb-1 block">رقم البطاقة</label>
                                   <input type="tel" value={cardNumber} onChange={handleCardNumberChange} placeholder="0000 0000 0000 0000" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" maxLength={19} required/>
                               </div>
                               <div>
                                   <label className="text-xs text-slate-300 mb-1 block">الاسم على البطاقة</label>
                                   <input type="text" value={cardName} onChange={e => setCardName(e.target.value)} placeholder="Full Name" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md" required/>
                               </div>
                               <div className="grid grid-cols-2 gap-4">
                                   <div>
                                       <label className="text-xs text-slate-300 mb-1 block">تاريخ الانتهاء</label>
                                       <input type="text" value={cardExpiry} onChange={handleExpiryChange} placeholder="MM / YY" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" required/>
                                   </div>
                                   <div>
                                       <label className="text-xs text-slate-300 mb-1 block">CVV</label>
                                       <input type="tel" value={cardCvv} onChange={e => setCardCvv(e.target.value.replace(/\D/g, ''))} placeholder="123" className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-md ltr-input" maxLength={4} required/>
                                   </div>
                               </div>
                               {cardError && <p className="text-sm text-red-400 text-center">{cardError}</p>}
                           </div>
                        ) : selectedMethod === 'BANK_TRANSFER' ? (
                            <div className="space-y-4 text-center">
                                <h3 className="font-bold text-fuchsia-400">تفاصيل الحساب البنكي للتحويل</h3>
                                <div className="bg-slate-800/50 p-4 rounded-lg space-y-2 text-right text-sm">
                                    <p><strong>اسم صاحب الحساب:</strong> {drhopeData.accountHolderName || 'غير متوفر'}</p>
                                    <p><strong>اسم البنك:</strong> {drhopeData.bankName || 'غير متوفر'}</p>
                                    <p><strong>رقم IBAN:</strong> <span dir="ltr" className="select-all">{drhopeData.ibanNumber || 'غير متوفر'}</span></p>
                                    <p><strong>رقم الحساب:</strong> <span dir="ltr" className="select-all">{drhopeData.accountNumber || 'غير متوفر'}</span></p>
                                    <p><strong>SWIFT:</strong> <span dir="ltr" className="select-all">{drhopeData.swiftCode || 'غير متوفر'}</span></p>
                                </div>
                                <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/30">
                                    <p className="text-sm font-bold text-amber-300">
                                        ملاحظة هامة: بعد التحويل، يرجى إرسال صورة من إثبات التحويل إلى رقم الواتساب لتفعيل اشتراكك.
                                    </p>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </form>

                <footer className="p-6 pt-0 flex-shrink-0">
                    <button
                        type="submit"
                        onClick={handleSubmit}
                        disabled={isProcessing || !selectedMethod}
                        className="w-full flex items-center justify-center gap-x-3 bg-theme-gradient-btn text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-theme-accent shadow-theme-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isProcessing ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                             selectedMethod === 'CARD' ? (
                                <>
                                    <LockClosedIcon className="w-5 h-5" />
                                    <span>ادفع الآن {amount.toFixed(2)} درهم</span>
                                </>
                            ) : (
                                <span>لقد قمت بالتحويل، أكمل الاشتراك</span>
                            )
                        )}
                    </button>
                    {selectedMethod === 'CARD' && (
                        <p className="text-xs text-slate-500 mt-3 text-center">
                            عمليات الدفع آمنة ومشفرة.
                        </p>
                    )}
                </footer>
            </div>
        </div>
    );
};

export default PaymentModal;
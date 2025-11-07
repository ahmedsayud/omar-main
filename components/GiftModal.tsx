import React, { useState, useMemo } from 'react';
import { Workshop, Package, User } from '../types';
import { useUser } from '../context/UserContext';
import { CloseIcon, PhoneIcon, UserIcon, WhatsAppIcon } from './icons';
import { GULF_COUNTRIES, ARAB_COUNTRIES } from '../constants';
import { toEnglishDigits, normalizePhoneNumber } from '../utils';

interface GiftModalProps {
  workshop: Workshop;
  selectedPackage: Package | null;
  onClose: () => void;
  onProceedToPayment: (details: { recipientName: string, recipientWhatsapp: string, giftMessage: string, totalAmount: number }) => void;
}

const GiftModal: React.FC<GiftModalProps> = ({ workshop, selectedPackage, onClose, onProceedToPayment }) => {
    const { currentUser } = useUser();
    
    // Recipient states
    const [recipientName, setRecipientName] = useState('');
    const [recipientWhatsapp, setRecipientWhatsapp] = useState('');
    const [recipientCountryCode, setRecipientCountryCode] = useState('');
    
    const [giftMessage, setGiftMessage] = useState('');
    const [error, setError] = useState('');

    const price = selectedPackage?.discountPrice ?? selectedPackage?.price ?? workshop.price ?? 0;

    const handleProceed = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!recipientName.trim() || !recipientWhatsapp.trim() || !recipientCountryCode) {
            setError('يرجى إدخال بيانات المستلم كاملة.');
            return;
        }
        
        const finalRecipientWhatsapp = recipientCountryCode === 'OTHER' ? recipientWhatsapp : recipientCountryCode + recipientWhatsapp;

        if (currentUser) {
            const normalizedGifterPhone = normalizePhoneNumber(currentUser.phone);
            const normalizedRecipientPhone = normalizePhoneNumber(finalRecipientWhatsapp);
            if (normalizedGifterPhone === normalizedRecipientPhone) {
                setError('لا يمكنك إهداء الورشة لنفسك. يرجى إدخال رقم هاتف المستلم الصحيح.');
                return;
            }
        }

        onProceedToPayment({
            recipientName,
            recipientWhatsapp: finalRecipientWhatsapp,
            giftMessage,
            totalAmount: price,
        });
    };

    const inputClass = "w-full p-2 bg-indigo-950/40 border border-slate-600 rounded-md focus:ring-fuchsia-500 focus:border-fuchsia-500 text-sm";
    const labelClass = "block mb-1 text-xs font-bold text-fuchsia-300";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-60 p-4">
            <form onSubmit={handleProceed} className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col max-h-[90vh]">
                <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0">
                    <h2 className="text-xl font-bold">إهداء ورشة: {workshop.title}</h2>
                    <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                </header>
                
                <div className="flex-grow overflow-y-auto p-6 space-y-6">
                    <p className="text-sm text-center text-slate-300 bg-black/20 p-3 rounded-lg border border-slate-700">
                        سيتم إنشاء رابط هدية فريد بعد إتمام الدفع. يمكنك نسخ هذا الرابط وإرساله مباشرة إلى من تحب.
                    </p>
                    
                    <div className="bg-black/20 p-4 rounded-lg border border-slate-700 space-y-3">
                        <h3 className="text-base font-bold text-white mb-3">بيانات المستلم</h3>
                        <div>
                            <label className={labelClass} htmlFor="recipientName">اسم المستلم</label>
                            <input type="text" id="recipientName" value={recipientName} onChange={e => setRecipientName(e.target.value)} className={inputClass} required />
                        </div>
                        <div>
                            <label className={labelClass}>رقم واتساب المستلم</label>
                            <select value={recipientCountryCode} onChange={e => setRecipientCountryCode(e.target.value)} className={`${inputClass} mb-2`} required>
                                <option value="" disabled>اختر الدولة</option>
                                <optgroup label="دول الخليج">{GULF_COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}</optgroup>
                                <optgroup label="دول عربية أخرى">{ARAB_COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}</optgroup>
                                <optgroup label="باقي دول العالم"><option value="OTHER">🌍 أخرى</option></optgroup>
                            </select>
                            <input type="tel" value={recipientWhatsapp} onChange={e => setRecipientWhatsapp(toEnglishDigits(e.target.value).replace(/\D/g, ''))} className={`${inputClass} ltr-input`} placeholder={recipientCountryCode === 'OTHER' ? "2XXXXXX" : "5XXXXXXX"} required disabled={!recipientCountryCode}/>
                        </div>
                    </div>

                    <div className="bg-black/20 p-4 rounded-lg border border-slate-700">
                        <h3 className="text-base font-bold text-white mb-3">رسالة إهداء (اختياري)</h3>
                        <textarea value={giftMessage} onChange={e => setGiftMessage(e.target.value)} rows={4} className={inputClass} placeholder="اكتب رسالتك هنا..."></textarea>
                    </div>

                    {error && <p className="text-sm text-red-400 text-center pt-2">{error}</p>}
                </div>

                <footer className="p-4 flex-shrink-0 bg-black/30 border-t border-violet-500/30 flex flex-col sm:flex-row justify-between items-center gap-4">
                     <div className="text-center sm:text-right">
                        <p className="text-sm text-slate-300">ملخص الدفع</p>
                        <p className="text-lg font-bold">الإجمالي: <span className="text-2xl text-fuchsia-400">{price.toFixed(2)} درهم</span></p>
                    </div>
                    <button type="submit" className="w-full sm:w-auto bg-theme-gradient-btn text-white font-bold py-3 px-8 rounded-lg transition-transform transform hover:scale-105">
                        الانتقال إلى الدفع
                    </button>
                </footer>
            </form>
            <style>{`.z-60 { z-index: 60; }`}</style>
        </div>
    );
};

export default GiftModal;
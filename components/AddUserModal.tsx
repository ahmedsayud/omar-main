import React, { useState } from 'react';
import { CloseIcon } from './icons';
import { GULF_COUNTRIES, ARAB_COUNTRIES } from '../constants';
import { useUser } from '../context/UserContext';
import { toEnglishDigits } from '../utils';

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { addUser, checkRegistrationAvailability } = useUser();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('');

  if (!isOpen) return null;
  
  const fullPhoneNumber = selectedCountryCode === 'OTHER' ? phone : selectedCountryCode + phone;

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();

    const nameParts = fullName.trim().split(/\s+/);
    if (nameParts.length < 2) {
      setError('يرجى إدخال الاسم الثنائي على الأقل (الاسم الأول واسم العائلة).');
      return;
    }
    
    if (!selectedCountryCode) {
        setError('يرجى اختيار كود الدولة أولاً.');
        return;
    }
    
    const isGulfOrArab = [...GULF_COUNTRIES, ...ARAB_COUNTRIES].some(
      (country) => country.code === selectedCountryCode
    );
    if (isGulfOrArab && phone.length < 8) {
      setError('للدول الخليجية والعربية، يجب ألا يقل رقم الهاتف عن 8 أرقام. مثل: 5XXXXXXX');
      return;
    }

    // FIX: Destructure 'emailUser' and 'phoneUser' instead of non-existent 'emailExists' and 'phoneExists'.
    const { emailUser, phoneUser } = checkRegistrationAvailability(email, fullPhoneNumber);
    if (emailUser) {
        setError('هذا الايميل مسجل لدينا');
        return;
    }
    if (phoneUser) {
        setError('هذا الرقم مسجل لدينا');
        return;
    }

    setError('');
    addUser(fullName, email, fullPhoneNumber);
    onSuccess('تمت إضافة المستفيد بنجاح!');
    onClose();
  };
  
  const inputClass = "w-full p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-yellow-500 focus:border-yellow-500 text-sm text-white font-bold placeholder:text-slate-400/70";
  const labelClass = "block mb-1 text-sm font-bold text-yellow-300 tracking-wide";
  
  const isPhoneDisabled = !selectedCountryCode;
  const isOtherCountrySelected = selectedCountryCode === 'OTHER';

  const phoneInputSection = (
    <div>
      <label className={labelClass}>رقم الهاتف</label>
      <div className="space-y-2">
        <select
          value={selectedCountryCode}
          onChange={e => {
            setSelectedCountryCode(e.target.value);
            setPhone(''); 
          }}
          className={inputClass}
        >
          <option value="" disabled>اختر الدولة</option>
          <optgroup label="دول الخليج">
            {GULF_COUNTRIES.map(country => (
              <option key={country.name} value={country.code}>
                {country.flag} {country.name} ({country.code})
              </option>
            ))}
          </optgroup>
          <optgroup label="دول عربية أخرى">
            {ARAB_COUNTRIES.map(country => (
              <option key={country.name} value={country.code}>
                {country.flag} {country.name} ({country.code})
              </option>
            ))}
          </optgroup>
          <optgroup label="باقي دول العالم">
             <option value="OTHER">🌍 باقي دول العالم</option>
          </optgroup>
        </select>
        <input 
            type="tel" 
            value={phone} 
            onChange={e => {
                const englishDigits = toEnglishDigits(e.target.value);
                setPhone(englishDigits.replace(/[^0-9]/g, ''));
            }}
            className={`${inputClass} disabled:cursor-not-allowed`}
            required 
            disabled={isPhoneDisabled}
            placeholder={isPhoneDisabled ? "اختر الدولة أولاً" : (isOtherCountrySelected ? "2XXXXXX" : "5XXXXXXX")}
        />
      </div>
      {isOtherCountrySelected && (
        <p className="text-sm text-white font-bold mt-2 text-center">
            اكتب رقم التليفون مع الكود من غير + و 00
        </p>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-60 p-4">
      <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-lg border border-yellow-500/50 max-h-[90vh] flex flex-col">
        <header className="p-4 flex justify-between items-center border-b border-yellow-500/50 flex-shrink-0">
          <h2 className="text-xl font-bold text-yellow-300">إضافة مستفيد جديد</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
        </header>
        <form onSubmit={handleAddUser} className="p-6 overflow-y-auto space-y-6">
          {error && <p className="text-red-400 font-bold text-center mb-4">{error}</p>}

          <div>
            <label className={labelClass}>الاسم الكامل</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>البريد الإلكتروني</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} required />
          </div>
          {phoneInputSection}

          <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-slate-700">
            <button type="button" onClick={onClose} className="py-2 px-4 rounded-md bg-slate-600 hover:bg-slate-500 text-white font-bold text-sm transition-colors">
              إلغاء
            </button>
            <button type="submit" className="py-2 px-4 rounded-md bg-yellow-600 hover:bg-yellow-500 text-white font-bold text-sm">
              إضافة المستفيد
            </button>
          </div>
        </form>
      </div>
       <style>{`.z-60 { z-index: 60; }`}</style>
    </div>
  );
};

export default AddUserModal;
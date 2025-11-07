import React, { useState } from 'react';
import { CloseIcon, ChatBubbleIcon } from './icons';
import { useUser } from '../context/UserContext';

interface ConsultationRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ConsultationRequestModal: React.FC<ConsultationRequestModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { currentUser, drhopeData, addConsultationRequest } = useUser();
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');

  const settings = drhopeData.consultationSettings || { defaultDurationMinutes: 50, defaultFee: 450, consultationsEnabled: true };
  const consultationsEnabled = settings.consultationsEnabled ?? true;

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('يرجى كتابة موضوع الاستشارة.');
      return;
    }
    if (!currentUser) {
      setError('حدث خطأ. يرجى تسجيل الدخول مرة أخرى.');
      return;
    }
    setError('');
    addConsultationRequest(currentUser.id, subject);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div 
        className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col"
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30">
          <h2 className="text-xl font-bold">طلب استشارة خاصة</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
        </header>
        
        {consultationsEnabled ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <p className="text-sm text-center text-slate-300 bg-black/20 p-3 rounded-lg border border-slate-700">
              سيتم مراجعة طلبك والموافقة عليه من قبل الإدارة، ثم إرسال التفاصيل إليك.
            </p>
            
            <div>
              <label htmlFor="subject" className="block mb-2 text-sm font-bold text-fuchsia-400">موضوع الاستشارة</label>
              <textarea
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                rows={5}
                className="w-full p-2 bg-indigo-950/40 border border-slate-600 rounded-md focus:ring-fuchsia-500 focus:border-fuchsia-500"
                placeholder="اكتب هنا شرحاً موجزاً لموضوع الاستشارة التي ترغب بها..."
                required
              />
            </div>

            {error && <p className="text-sm text-red-400 text-center">{error}</p>}

            <footer className="pt-4 flex justify-end gap-4 border-t border-slate-700">
              <button type="button" onClick={onClose} className="py-2 px-6 rounded-md bg-slate-600 hover:bg-slate-500 text-white font-bold text-sm">إلغاء</button>
              <button type="submit" className="py-2 px-6 rounded-md bg-theme-gradient-btn text-white font-bold text-sm flex items-center gap-x-2">
                <ChatBubbleIcon className="w-5 h-5"/>
                <span>إرسال الطلب</span>
              </button>
            </footer>
          </form>
        ) : (
          <div className="p-8 text-center">
              <ChatBubbleIcon className="w-16 h-16 mx-auto text-fuchsia-500/50 mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">خدمة الاستشارات مغلقة</h3>
              <p className="text-slate-300">عذراً، خدمة الاستشارات الخاصة مغلقة حالياً. يرجى المحاولة في وقت لاحق.</p>
              <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 py-2 px-6 rounded-md bg-slate-600 hover:bg-slate-500 text-white font-bold text-sm"
              >
                  إغلاق
              </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConsultationRequestModal;
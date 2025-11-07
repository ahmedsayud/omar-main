import React from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'تأكيد',
  cancelText = 'إلغاء',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-[100] p-4">
      <div 
        className="bg-slate-900/70 backdrop-blur-2xl rounded-lg shadow-2xl w-full max-w-md border border-yellow-500/50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-4 text-center border-b border-yellow-500/30">
          <h2 className="text-lg font-bold text-yellow-300">{title}</h2>
        </header>
        <div className="p-6 text-center">
          <p className="text-slate-200">{message}</p>
        </div>
        <footer className="p-4 flex justify-center gap-4">
          <button
            onClick={onClose}
            className="py-2 px-6 rounded-md bg-slate-600 hover:bg-slate-500 transition-colors text-white font-bold text-sm"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="py-2 px-6 rounded-md bg-yellow-600 hover:bg-yellow-500 transition-colors text-white font-bold text-sm"
          >
            {confirmText}
          </button>
        </footer>
      </div>
    </div>
  );
};
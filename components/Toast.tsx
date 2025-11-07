import React, { useState, useEffect } from 'react';
// Import ExclamationCircleIcon for warnings/errors
import { CheckCircleIcon, CloseIcon, ExclamationCircleIcon } from './icons';

// Define the possible toast types
type ToastType = 'success' | 'warning' | 'error';

interface ToastProps {
  message: string;
  type: ToastType; // Use the new type
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleClose();
    }, 4000); // Auto close after 4 seconds

    return () => {
      clearTimeout(timer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 500); // Match animation duration
  };

  const successClasses = {
    bg: 'bg-slate-900/80 backdrop-blur-lg',
    border: 'border-fuchsia-500',
    iconColor: 'text-fuchsia-400',
  };

  const warningClasses = {
    bg: 'bg-yellow-900/80 backdrop-blur-lg',
    border: 'border-yellow-500',
    iconColor: 'text-yellow-400',
  };

  const errorClasses = {
    bg: 'bg-red-900/80 backdrop-blur-lg',
    border: 'border-red-500',
    iconColor: 'text-red-400',
  };

  const typeClasses = type === 'success' ? successClasses : type === 'warning' ? warningClasses : errorClasses;
  const Icon = type === 'success' ? CheckCircleIcon : ExclamationCircleIcon;


  return (
    <div
      className={`fixed top-5 right-5 z-50 w-full max-w-sm p-4 rounded-lg shadow-2xl border ${typeClasses.bg} ${typeClasses.border} ${isClosing ? 'animate-slide-out' : 'animate-slide-in'}`}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <Icon className={`h-6 w-6 ${typeClasses.iconColor}`} />
        </div>
        <div className="ml-3 w-0 flex-1 pt-0.5">
          <p className="text-sm font-medium text-slate-200 text-glow-animation">{message}</p>
        </div>
        <div className="ml-4 flex-shrink-0 flex">
          <button
            onClick={handleClose}
            className="inline-flex rounded-md text-gray-300 hover:text-white focus:outline-none"
          >
            <span className="sr-only">Close</span>
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Toast;
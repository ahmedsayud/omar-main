import React from 'react';
import { useUser } from '../context/UserContext';
import { BellIcon, CloseIcon } from './icons';
import { timeSince } from '../utils';

interface NotificationsPanelProps {
  onClose: () => void;
  isMobile?: boolean;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ onClose, isMobile = false }) => {
  const { notifications } = useUser();

  const content = (
    <>
      <div className="p-4 border-b border-slate-700 flex justify-between items-center flex-shrink-0">
        <h3 className="font-bold text-white text-base">الإشعارات</h3>
        {isMobile && (
            <button 
            onClick={onClose} 
            className="p-2 -m-2 rounded-full text-slate-300 hover:bg-white/20"
            aria-label="إغلاق الإشعارات"
            >
            <CloseIcon className="w-6 h-6" />
            </button>
        )}
      </div>
      <div className={isMobile ? 'flex-grow overflow-y-auto' : 'max-h-96 overflow-y-auto'}>
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div key={notification.id} className={`p-4 border-b border-slate-800/50 hover:bg-purple-500/20 transition-all duration-200 flex gap-x-4 items-start relative ${
                !notification.read ? 'bg-gradient-to-r from-fuchsia-500/15 via-transparent glowing-border-pulse' : 'border-l-4 border-transparent'
            }`}>
                <div className="flex-shrink-0 pt-1">
                    <BellIcon className={`w-5 h-5 ${!notification.read ? 'text-fuchsia-400' : 'text-slate-500'}`} />
                </div>
                <div className="flex-grow min-w-0">
                    <p className={`text-sm mb-1 break-words ${notification.read ? 'text-slate-300' : 'text-white font-semibold'}`}>{notification.message}</p>
                    <p className="text-slate-400 text-xs">{timeSince(notification.timestamp)}</p>
                </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center h-full">
            <div className="relative mb-4">
                <BellIcon className="w-16 h-16 text-fuchsia-500/50" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-fuchsia-500 rounded-full filter blur-2xl opacity-30"></div>
            </div>
            <p className="font-bold text-slate-100 text-lg bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-purple-400">لا توجد إشعارات بعد</p>
            <p className="text-sm mt-1">ستظهر التحديثات المهمة للورشات هنا.</p>
          </div>
        )}
      </div>
    </>
  );

  if (isMobile) {
    return (
      <div className="h-full flex flex-col">
        {content}
      </div>
    )
  }

  return (
    <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-indigo-900/40 backdrop-blur-2xl rounded-md shadow-2xl border border-white/20 z-20">
      {content}
    </div>
  );
};

export default NotificationsPanel;
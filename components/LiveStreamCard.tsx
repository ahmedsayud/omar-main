import React from 'react';
import { User } from '../types';
import { VideoIcon, LoginIcon } from './icons';

interface LiveStreamCardProps {
    workshopId: number;
    workshopTitle: string;
    zoomLink: string;
    user: User | null;
    onLoginRequest: () => void;
    onZoomRedirect: (zoomLink: string, workshopId: number) => void;
}

const LiveStreamCard: React.FC<LiveStreamCardProps> = ({ workshopId, workshopTitle, zoomLink, user, onLoginRequest, onZoomRedirect }) => {
    
    const handleLinkClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!user) {
            e.preventDefault();
            onLoginRequest();
            return;
        }

        const isSubscribed = user.subscriptions.some(sub => sub.workshopId === workshopId);
        if (!isSubscribed) {
            e.preventDefault();
            alert(`عفواً، الوصول إلى بث ورشة "${workshopTitle}" متاح فقط للمشتركين.`);
        } else {
            onZoomRedirect(zoomLink, workshopId);
        }
    };

    return (
        <div className="group relative max-w-xl mx-auto my-6 sm:my-10">
            {/* Outer animated glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-600 rounded-2xl blur-lg opacity-50 group-hover:opacity-75 transition duration-500 animate-pulse"></div>
            
            {/* Main card */}
            <div className="relative bg-gradient-to-br from-slate-950/80 via-violet-900/70 to-slate-950/80 backdrop-blur-2xl rounded-2xl shadow-2xl p-4 sm:p-6 text-center flex flex-col items-center transform group-hover:-translate-y-1 transition-transform duration-300 border border-slate-700 ring-1 ring-white/10">

                {/* Icon section with pulsing effect */}
                <div className="relative mb-4">
                    <span className="absolute -inset-1.5 animate-ping rounded-full bg-fuchsia-400 opacity-50"></span>
                    <div className="relative bg-fuchsia-500/20 p-3 rounded-full border-2 border-fuchsia-400/50 shadow-lg">
                        <VideoIcon className="w-6 h-6 sm:w-8 sm:h-8 text-fuchsia-100"/>
                    </div>
                </div>

                {/* Title with "LIVE" badge */}
                <h3 className="flex items-center justify-center gap-x-3 text-sm font-bold text-white tracking-wide mb-2">
                    <span>البث المباشر عبر ZOOM</span>
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                </h3>
                
                <p className="text-slate-400 mb-4 max-w-md text-xs sm:text-sm">
                    انضم الآن إلى ورشة "{workshopTitle}" مباشرة عبر ZOOM لتجربة تفاعلية فريدة.
                </p>
                
                {/* Action button */}
                <button
                    onClick={handleLinkClick}
                    className="inline-flex items-center justify-center gap-x-3 bg-theme-gradient-btn text-white font-bold py-2 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-theme-accent shadow-theme-accent-hover text-sm"
                >
                    <LoginIcon className="w-5 h-5" />
                    <span>الدخول إلى البث</span>
                </button>
                
                {/* Helper text */}
                {!user && <p className="text-white text-center mt-3 text-xs">يجب تسجيل الدخول أولاً للتحقق من اشتراكك.</p>}
                {user && !user.subscriptions.some(sub => sub.workshopId === workshopId) && <p className="text-fuchsia-400 text-center mt-3 text-xs">للوصول إلى البث، يرجى الاشتراك في هذه الورشة أولاً.</p>}
            </div>
        </div>
    );
};

export default LiveStreamCard;
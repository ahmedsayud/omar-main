import React from 'react';
import { Workshop, User, SubscriptionStatus } from '../types';
import { formatArabicDate, formatArabicTime } from '../utils';
import { CalendarIcon, GlobeAltIcon, TagIcon, AcademicCapIcon, CheckCircleIcon, VideoIcon } from './icons';

interface WorkshopCardProps {
  workshop: Workshop;
  user: User | null;
  onEnroll: (workshopId: number, selectedPackageId?: number) => void;
  onOpenDetails: (workshopId: number) => void;
}

const WorkshopCard: React.FC<WorkshopCardProps> = ({ workshop, user, onEnroll, onOpenDetails }) => {

  const handleOpenDetails = () => {
    onOpenDetails(workshop.id);
  }

  const dateDisplay = workshop.endDate 
    ? `من ${formatArabicDate(workshop.startDate)} إلى ${formatArabicDate(workshop.endDate)}`
    : formatArabicDate(workshop.startDate);
    
  let locationDisplay;
  if (workshop.location === 'حضوري' || workshop.location === 'أونلاين وحضوري') {
      locationDisplay = [workshop.hotelName, workshop.city, workshop.country].filter(Boolean).join(', ');
  } else if (workshop.location === 'أونلاين') {
      locationDisplay = workshop.application ? `أونلاين عبر ${workshop.application}` : 'أونلاين';
  } else { // مسجلة
      locationDisplay = `${workshop.location}, ${workshop.country}`;
  }


  const isSubscribed = user?.subscriptions.some(sub => sub.workshopId === workshop.id && sub.status !== SubscriptionStatus.REFUNDED);

  const locationTypeClasses = {
    'أونلاين': 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    'حضوري': 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    'مسجلة': 'bg-violet-500/10 text-violet-300 border-violet-500/30',
    'أونلاين وحضوري': 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  };

  const priceToDisplay = workshop.price ?? (workshop.packages?.[0]?.price);

  return (
    <div 
      className="bg-theme-gradient backdrop-blur-sm rounded-2xl border border-slate-700/50 flex flex-col h-full transition-all duration-300 transform hover:-translate-y-2 hover:shadow-2xl hover:shadow-fuchsia-500/20 card-animated-border"
      style={{ '--glow-color': 'var(--color-accent)' } as React.CSSProperties}
    >
      {/* Card Header - UNIFIED */}
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex justify-start mb-2">
            <span className={`px-3 py-1 text-xs font-bold rounded-full border ${locationTypeClasses[workshop.location]}`}>
                {workshop.location}
            </span>
        </div>
        <div className="text-center min-h-[5.5rem] flex flex-col justify-center items-center">
            <h3 className="text-lg font-bold text-white leading-snug">{workshop.title}</h3>
            <div className="flex items-center justify-center gap-x-2 text-slate-400 text-xs mt-6">
                <AcademicCapIcon className="w-4 h-4" />
                <span className="font-semibold">{workshop.instructor}</span>
            </div>
        </div>
      </div>
      
      {/* Card Body */}
      <div className="p-5 flex-grow">
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-x-3 text-slate-300">
            <GlobeAltIcon className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
            <span>{locationDisplay}</span>
          </div>
          {!workshop.isRecorded && (
            <>
              <div className="flex items-center gap-x-3 text-slate-300">
                <CalendarIcon className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
                <span>{dateDisplay}</span>
              </div>
              <div className="flex items-center gap-x-3 text-slate-300">
                <span className="w-5 text-center text-fuchsia-400 text-lg flex-shrink-0">⏰</span>
                <span>{formatArabicTime(workshop.startTime)}{workshop.endTime ? ` - ${formatArabicTime(workshop.endTime)}` : ''}</span>
              </div>
            </>
          )}
          {workshop.isRecorded && (
             <div className="flex items-center gap-x-3 text-slate-300">
                <VideoIcon className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
                <span>متاحة للمشاهدة فور الاشتراك</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Card Footer */}
      <div className="p-5 border-t border-slate-700/50 mt-auto bg-black/20 rounded-b-2xl">
        {isSubscribed ? (
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-x-2 text-green-400 font-bold text-sm">
              <CheckCircleIcon className="w-5 h-5" />
              <span>أنت مشترك</span>
            </div>
            <button 
              onClick={handleOpenDetails} 
              className="bg-transparent border border-fuchsia-500 text-fuchsia-400 font-bold py-2 px-5 rounded-lg transition-all duration-300 hover:bg-fuchsia-500/20 hover:text-white text-sm"
            >
              عرض التفاصيل
            </button>
          </div>
        ) : (
          <div className="flex justify-between items-center">
            {workshop.location === 'حضوري' || workshop.location === 'أونلاين وحضوري' ? (
              <div className="text-sm text-fuchsia-300 font-bold">باقات متعددة</div>
            ) : priceToDisplay !== undefined ? (
              <div className="flex items-center gap-x-2">
                <TagIcon className="w-5 h-5 text-fuchsia-400" />
                <span className="text-xl font-bold text-white">{priceToDisplay}</span>
                <span className="text-sm text-slate-400">درهم</span>
              </div>
            ) : (
                <div className="text-sm text-fuchsia-300 font-bold">باقات متعددة</div>
            )}
            <button 
              onClick={handleOpenDetails} 
              className="bg-theme-gradient-btn text-white font-bold py-2 px-5 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-theme-accent shadow-theme-accent-hover text-sm"
            >
              التفاصيل والاشتراك
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkshopCard;
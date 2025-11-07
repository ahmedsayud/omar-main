import React, { useMemo } from 'react';
import { useUser } from '../context/UserContext';
import { CloseIcon, StarIcon, AcademicCapIcon } from './icons';

interface ReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RatingStars: React.FC<{ rating: number }> = ({ rating }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <StarIcon key={i} className="w-5 h-5 text-yellow-400" filled={i < rating} />
        ))}
    </div>
);

const ReviewsModal: React.FC<ReviewsModalProps> = ({ isOpen, onClose }) => {
  const { workshops } = useUser();

  const allReviews = useMemo(() => {
    return workshops
      .flatMap(w => (w.reviews || []).map(r => ({ ...r, workshopTitle: w.title, workshopInstructor: w.instructor })))
      .filter(r => !r.isDeleted)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [workshops]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 transition-opacity"
      onClick={onClose}
    >
      <div 
        className="bg-theme-gradient backdrop-blur-2xl rounded-lg shadow-2xl w-full max-w-4xl border border-fuchsia-500/50 relative max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-4 flex justify-between items-center border-b border-fuchsia-500/30 flex-shrink-0">
          <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-purple-400 tracking-wider">آراء المشتركات</h2>
          <button 
            onClick={onClose} 
            aria-label="إغلاق"
            className="text-slate-300 bg-slate-800/70 hover:bg-pink-500/80 hover:text-white rounded-full p-2 transition-all"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="flex-grow p-6 overflow-y-auto">
          {allReviews.length > 0 ? (
            <div className="space-y-6">
              {allReviews.map(review => (
                <div key={review.id} className="bg-black/20 p-4 rounded-lg border border-slate-700/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-white">{review.workshopTitle}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-x-1"><AcademicCapIcon className="w-4 h-4" /> {review.workshopInstructor}</p>
                    </div>
                    <RatingStars rating={review.rating} />
                  </div>
                  <blockquote className="mt-3 border-r-4 border-fuchsia-500/50 pr-4">
                    <p className="text-slate-200 italic">"{review.comment}"</p>
                  </blockquote>
                  <div className="text-right text-xs text-slate-400 mt-3">
                    - {review.fullName}, {new Date(review.date).toLocaleDateString('ar-EG-u-nu-latn')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400 text-center">
              <p>لا توجد آراء متاحة حالياً.</p>
            </div>
          )}
        </div>
      </div>
       <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default ReviewsModal;
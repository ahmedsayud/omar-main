// FIX: Import `useMemo` from `react` to resolve 'Cannot find name' error.
import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import { User, Page, Workshop, NoteResource, SubscriptionStatus, Package, Recording, Product, Order, OrderStatus, ConsultationRequest, ThemeColors, PendingGift, Subscription } from './types';
import WorkshopsPage from './pages/WorkshopsPage';
import WhatsAppButton from './components/WhatsAppButton';
import IntroAnimation from './components/IntroAnimation';
import NavigationHubModal from './components/NavigationHubModal';
import VideoModal from './components/VideoModal';
import PhotoAlbumModal from './components/PhotoAlbumModal';
import InstagramModal from './components/InstagramModal';
import Toast from './components/Toast';
import { useUser } from './context/UserContext';
import ZoomRedirectModal from './components/ZoomRedirectModal';
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
// FIX: Corrected lazy import path for AdminPage to ensure proper module resolution.
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
import AttachmentViewerModal from './components/AttachmentViewerModal';
import { formatArabicDate, formatArabicTime, isWorkshopExpired } from './utils';
import RecordingPledgeModal from './components/RecordingPledgeModal';
import MusicPlayer from './components/MusicPlayer';
import ReviewsModal from './components/ReviewsModal';
import WorkshopDetailsModal from './components/WorkshopDetailsModal';
import TestEmailViewerModal from './components/TestEmailViewerModal';
import { ShieldCheckIcon, GiftIcon, ClipboardCopyIcon, AcademicCapIcon, CalendarIcon, GlobeAltIcon, CogIcon } from './components/icons';
import PaymentModal from './components/PaymentModal';
import WatchPage from './pages/WatchPage';
import Chatbot from './components/Chatbot';
import BoutiqueModal from './components/BoutiqueModal';
import ProductCheckoutModal from './components/ProductCheckoutModal';
import PartnersModal from './components/PartnersModal';
import ConsultationRequestModal from './components/ConsultationRequestModal';
// FIX: Changed default import of ConfirmationModal to a named import.
import { ConfirmationModal } from './components/ConfirmationModal';
import { trackEvent } from './analytics';
import GiftModal from './components/GiftModal';
import { sendWhatsAppMessage } from './services/whatsappService';
// FIX: Changed import of InvoiceModal from default to named import to resolve module export error.
import { InvoiceModal } from './components/InvoiceModal';


type AppState = 'intro' | 'main';

interface AuthModalConfig {
  isOpen: boolean;
  isClosable: boolean;
  showRegister: boolean;
  onBack?: () => void;
  loginOnlyTitle?: string;
  loginButtonText?: string;
}

type ToastType = 'success' | 'warning' | 'error';
interface ToastState {
  message: string;
  type: ToastType;
  isVisible: boolean;
}

interface ZoomRedirectModalState {
  isOpen: boolean;
  zoomLink: string;
}

interface PledgeModalState {
    isOpen: boolean;
    workshop: Workshop | null;
    recording: Recording | null;
    onConfirm: () => void;
}

interface PaymentIntent {
  type: 'workshop' | 'consultation';
  item: Workshop | ConsultationRequest;
  pkg?: Package;
  requestedMethod?: 'CARD' | 'BANK_TRANSFER';
}

interface GiftPaymentIntent {
  type: 'gift';
  item: Workshop;
  pkg?: Package;
  recipientName: string;
  recipientWhatsapp: string;
  giftMessage: string;
  totalAmount: number;
  requestedMethod?: 'CARD' | 'BANK_TRANSFER';
}

// --- START OF IN-FILE MODAL DEFINITIONS ---

const GiftLinkModal: React.FC<{ giftLink: string; onClose: () => void }> = ({ giftLink, onClose }) => {
    const [isCopied, setIsCopied] = useState(false);
    const linkInputRef = useRef<HTMLInputElement>(null);

    const handleCopy = () => {
        if (linkInputRef.current) {
            linkInputRef.current.select();
            document.execCommand('copy');
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-60 p-4">
            <div className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col p-8 text-center">
                <GiftIcon className="w-16 h-16 mx-auto text-fuchsia-400 mb-4" />
                <h2 className="text-xl font-bold mb-2">تم إنشاء رابط الهدية بنجاح!</h2>
                <p className="text-slate-300 mb-6">انسخ الرابط التالي وأرسله إلى من تحب. سيتمكن من قبول الهدية وتفعيل الاشتراك بنفسه.</p>
                <div className="flex items-center gap-x-2">
                    <input ref={linkInputRef} type="text" readOnly value={giftLink} className="flex-grow p-2 bg-slate-800/60 border border-slate-600 rounded-lg text-sm ltr-input select-all" />
                    <button onClick={handleCopy} className="py-2 px-4 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-sm font-bold w-24">
                        {isCopied ? 'تم النسخ!' : 'نسخ'}
                    </button>
                </div>
                <button onClick={onClose} className="mt-6 text-sm text-slate-400 hover:underline">إغلاق</button>
            </div>
            <style>{`.z-60 { z-index: 60; }`}</style>
        </div>
    );
};

const ClaimGiftModal: React.FC<{
    pendingGift: PendingGift;
    workshop: Workshop;
    onClose: () => void;
    onClaim: () => void;
}> = ({ pendingGift, workshop, onClose, onClaim }) => {
    const dateDisplay = workshop.endDate 
        ? `من ${formatArabicDate(workshop.startDate)} إلى ${formatArabicDate(workshop.endDate)}`
        : formatArabicDate(workshop.startDate);
        
    let locationDisplay;
    if (workshop.location === 'حضوري') {
        locationDisplay = `${workshop.city}, ${workshop.country}`;
    } else {
        locationDisplay = `${workshop.location}, ${workshop.country}`;
    }
    if (workshop.hotelName) {
        locationDisplay = `${workshop.hotelName}, ${locationDisplay}`;
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-60 p-4">
            <div className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 flex flex-col p-8 text-center">
                <GiftIcon className="w-16 h-16 mx-auto text-fuchsia-400 mb-4" />
                <h2 className="text-xl font-bold mb-2">لديك هدية من {pendingGift.gifterName}!</h2>
                
                <p className="text-slate-300 mb-4">لقد أهداك اشتراكاً في ورشة:</p>
                
                <div className="bg-black/20 p-4 rounded-lg text-right space-y-2 mb-4 border border-slate-700">
                    <h3 className="text-lg font-bold text-white text-center">{workshop.title}</h3>
                    <p className="text-sm text-slate-300 flex items-center gap-x-2"><AcademicCapIcon className="w-5 h-5 text-fuchsia-400"/> <strong>المدربة:</strong> {workshop.instructor}</p>
                    <p className="text-sm text-slate-300 flex items-center gap-x-2"><CalendarIcon className="w-5 h-5 text-fuchsia-400"/> <strong>التاريخ:</strong> {dateDisplay}</p>
                    <p className="text-sm text-slate-300 flex items-center gap-x-2"><GlobeAltIcon className="w-5 h-5 text-fuchsia-400"/> <strong>نوع الورشة:</strong> {locationDisplay}</p>
                </div>

                {pendingGift.giftMessage && (
                    <blockquote className="border-r-4 border-fuchsia-500/50 pr-4 text-right mb-6 bg-black/20 p-3 rounded-lg">
                        <p className="italic">"{pendingGift.giftMessage}"</p>
                    </blockquote>
                )}
                <button onClick={onClaim} className="w-full bg-theme-gradient-btn text-white font-bold py-3 rounded-lg transition-transform transform hover:scale-105">
                    قبول الهدية وتفعيل الاشتراك
                </button>
                <button onClick={onClose} className="mt-4 text-sm text-slate-400 hover:underline">إغلاق</button>
            </div>
            <style>{`.z-60 { z-index: 60; }`}</style>
        </div>
    );
};

// --- END OF IN-FILE MODAL DEFINITIONS ---


const hexToRgb = (hex: string): string => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '0, 0, 0';
};


const App: React.FC = () => {
  const { currentUser, users, workshops, products, logout, addNotificationForMultipleUsers, emailPreview, clearEmailPreview, enrollWithPendingApproval, placeOrder, drhopeData, activeTheme, addSubscription, updateConsultationRequest, addUser, checkRegistrationAvailability, pendingGifts, addPendingGift, claimGift, logRecordingView, markAttendance } = useUser();
  const [appState, setAppState] = useState<AppState>('intro');
  const [isHubModalOpen, setIsHubModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<Page>(Page.WORKSHOPS);
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [postLoginRedirect, setPostLoginRedirect] = useState<string | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isPhotoAlbumModalOpen, setIsPhotoAlbumModalOpen] = useState(false);
  const [isInstagramModalOpen, setIsInstagramModalOpen] = useState(false);
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
  const [isPartnersModalOpen, setIsPartnersModalOpen] = useState(false);
  const [isConsultationRequestModalOpen, setIsConsultationRequestModalOpen] = useState(false);
  const [profileToView, setProfileToView] = useState<User | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [adminPanelEverOpened, setAdminPanelEverOpened] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(true);
  const [openedWorkshopId, setOpenedWorkshopId] = useState<number | null>(null);
  const prevWorkshopsRef = useRef<Workshop[]>(workshops);
  const [zoomRedirectModalState, setZoomRedirectModalState] = useState<ZoomRedirectModalState>({ isOpen: false, zoomLink: '' });
  
  const [watchingRecording, setWatchingRecording] = useState<{ workshop: Workshop; recording: Recording } | null>(null);

  const [pledgeModalState, setPledgeModalState] = useState<PledgeModalState>({ isOpen: false, workshop: null, recording: null, onConfirm: () => {} });
  const [viewingAttachment, setViewingAttachment] = useState<NoteResource | null>(null);
  
  const [paymentModalIntent, setPaymentModalIntent] = useState<PaymentIntent | GiftPaymentIntent | null>(null);
  const [postLoginPaymentIntent, setPostLoginPaymentIntent] = useState<PaymentIntent | GiftPaymentIntent | null>(null);
  const [giftModalIntent, setGiftModalIntent] = useState<{ workshop: Workshop, pkg: Package | null } | null>(null);
  const [postLoginGiftIntent, setPostLoginGiftIntent] = useState<{ workshop: Workshop, pkg: Package | null } | null>(null);
  
  const [invoiceToShow, setInvoiceToShow] = useState<{ user: User; subscription: Subscription } | null>(null);
  // Gift link states
  const [giftLinkToShow, setGiftLinkToShow] = useState<string | null>(null);
  const [giftToClaim, setGiftToClaim] = useState<{ pendingGift: PendingGift, workshop: Workshop } | null>(null);

  // Boutique state
  const [cart, setCart] = useState<Map<number, number>>(() => {
    const savedCart = localStorage.getItem('nawaya_cart');
    return savedCart ? new Map(JSON.parse(savedCart)) : new Map();
  });
  const [isBoutiqueModalOpen, setIsBoutiqueModalOpen] = useState(false);
  const [isProductCheckoutOpen, setIsProductCheckoutOpen] = useState(false);

  const [authModalConfig, setAuthModalConfig] = useState<AuthModalConfig>({
    isOpen: false,
    isClosable: true,
    showRegister: true,
    onBack: undefined,
    loginOnlyTitle: undefined,
    loginButtonText: undefined,
  });
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'success',
    isVisible: false,
  });

  const initialHubShownRef = useRef(false);

  const [parentModal, setParentModal] = useState<(() => void) | null>(null);

  const handleCloseChildModal = (closeFn: () => void) => {
      closeFn();
      if (parentModal) {
          parentModal();
          setParentModal(null);
      }
  };
  
  useEffect(() => {
    const theme = activeTheme;
    const styleId = 'dynamic-theme-styles';
    let styleElement = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = styleId;
        document.head.appendChild(styleElement);
    }

    const colors = theme as ThemeColors;
    styleElement.innerHTML = `
        :root {
            --color-bg-from: ${colors.background.from};
            --color-bg-to: ${colors.background.to};
            --color-bg-balance: ${colors.background.balance || 50}%;
            --color-btn-from: ${colors.button.from};
            --color-btn-to: ${colors.button.to};
            --color-btn-balance: ${colors.button.balance || 50}%;
            --color-card-from: ${colors.card.from};
            --color-card-to: ${colors.card.to};
            --color-card-balance: ${colors.card.balance || 50}%;
            --color-text-primary: ${colors.text.primary};
            --color-text-accent: ${colors.text.accent};
            --color-text-accent-rgb: ${hexToRgb(colors.text.accent)};
            --glow-color: ${colors.glow.color};
            --glow-intensity-factor: ${(colors.glow.intensity || 50) / 50};
            --glow-border-width: ${colors.glow.borderWidth ?? 2}px;
            --glow-animation-speed: ${colors.glow.animationSpeed ?? 4}s;

            /* For legacy compatibility, map button colors to primary/accent */
            --color-primary: ${colors.button.from};
            --color-accent: ${colors.button.to};
            --color-primary-rgb: ${hexToRgb(colors.button.from)};
            --color-accent-rgb: ${hexToRgb(colors.button.to)};
        }
    `;
  }, [activeTheme]);

  useEffect(() => {
    localStorage.setItem('nawaya_cart', JSON.stringify(Array.from(cart.entries())));
  }, [cart]);

  const hideToast = useCallback(() => {
    setToast(prev => ({ ...prev, isVisible: false }));
  }, []);

  const handleGiftClaimRoute = useCallback(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#claim-gift/')) {
        const giftId = hash.substring('#claim-gift/'.length);
        const gift = pendingGifts.find(g => g.id === giftId);

        if (gift) {
            if (gift.claimedByUserId) {
                const claimingUser = users.find(u => u.id === gift.claimedByUserId);
                showToast(`هذه الهدية تم قبولها بالفعل بواسطة ${claimingUser ? claimingUser.fullName : 'شخص آخر'}.`, 'warning');
                window.location.hash = '';
                return;
            }
            const workshop = workshops.find(w => w.id === gift.workshopId);
            if (workshop) {
                setGiftToClaim({ pendingGift: gift, workshop });
            } else {
                showToast('الورشة المرتبطة بهذه الهدية لم يعد متاحة.', 'error');
                window.location.hash = '';
            }
        } else {
            showToast('رابط الهدية غير صالح أو منتهي الصلاحية.', 'error');
            window.location.hash = '';
        }
    }
  }, [pendingGifts, users, workshops]);


  useEffect(() => {
    const timer = setTimeout(() => {
      setAppState('main');
      
      if (!initialHubShownRef.current) {
        initialHubShownRef.current = true;
        const hash = window.location.hash;
        if (!hash.startsWith('#watch/') && !hash.startsWith('#claim-gift/')) {
          setIsHubModalOpen(true);
        }
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleWatchRoute = useCallback(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#watch/')) {
      const [, workshopIdStr, recordingIndexStr] = hash.substring(7).split('/');
      const workshopId = parseInt(workshopIdStr, 10);
      const recordingIndex = parseInt(recordingIndexStr, 10);

      const workshop = workshops.find(w => w.id === workshopId);
      const recording = workshop?.recordings?.[recordingIndex];

      if (workshop && recording) {
        if (!currentUser) {
          setPostLoginRedirect(hash);
          openAuthModal({ isClosable: true, showRegister: false, loginOnlyTitle: 'يجب تسجيل الدخول لمشاهدة التسجيل' });
          return;
        }
        
        const isSubscribed = currentUser.subscriptions.some(sub => sub.workshopId === workshopId && sub.isApproved !== false);
        if (!isSubscribed) {
          showToast('أنت غير مشترك في هذه الورشة.', 'error');
          window.location.hash = ''; // Clear hash if not subscribed
          return;
        }

        setPledgeModalState({
          isOpen: true,
          workshop,
          recording,
          onConfirm: () => {
            if (currentUser) {
                logRecordingView(currentUser.id, workshop.id, recording.url);
            }
            setWatchingRecording({ workshop, recording });
            setPledgeModalState({ isOpen: false, workshop: null, recording: null, onConfirm: () => {} });
          }
        });
      }
    } else {
      setWatchingRecording(null);
    }
  }, [currentUser, workshops, logRecordingView]);
  
  useEffect(() => {
    window.addEventListener('hashchange', handleWatchRoute);
    window.addEventListener('hashchange', handleGiftClaimRoute);
    if(appState === 'main') {
        handleWatchRoute();
        handleGiftClaimRoute();
    }
    return () => {
        window.removeEventListener('hashchange', handleWatchRoute);
        window.removeEventListener('hashchange', handleGiftClaimRoute);
    }
  }, [appState, handleWatchRoute, handleGiftClaimRoute]);

  useEffect(() => {
    if (isAdminPanelOpen) { document.body.style.userSelect = 'auto'; } 
    else { document.body.style.userSelect = 'none'; }
  }, [isAdminPanelOpen]);
  
  const isAnyModalOpen = isHubModalOpen || authModalConfig.isOpen || !!profileToView || isMobileMenuOpen || !!openedWorkshopId || isVideoModalOpen || isPhotoAlbumModalOpen || isInstagramModalOpen || isReviewsModalOpen || isPartnersModalOpen || isConsultationRequestModalOpen || zoomRedirectModalState.isOpen || pledgeModalState.isOpen || !!viewingAttachment || isAdminPanelOpen || !!emailPreview || !!paymentModalIntent || isBoutiqueModalOpen || isProductCheckoutOpen || !!giftModalIntent || !!giftToClaim || !!invoiceToShow;
  const scrollYRef = useRef(0);

  useEffect(() => {
    if (isAnyModalOpen) {
      if (document.body.style.position !== 'fixed') {
        scrollYRef.current = window.scrollY;
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollYRef.current}px`;
        document.body.style.width = '100%';
        document.body.style.overflowY = 'scroll';
      }
    } else {
      if (document.body.style.position === 'fixed') {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflowY = '';
        window.scrollTo(0, scrollYRef.current);
      }
    }
  }, [isAnyModalOpen]);

  const openAuthModal = (config: Partial<Omit<AuthModalConfig, 'isOpen'>>) => setAuthModalConfig({ isOpen: true, isClosable: true, showRegister: true, ...config });
  const closeAuthModal = () => setAuthModalConfig(prev => ({ ...prev, isOpen: false }));
  const showToast = (message: string, type: ToastType = 'success') => setToast({ message, type, isVisible: true });
  
  const executeLiveStreamAction = (workshop: Workshop) => {
    if (!currentUser) return; // Should already be checked, but for safety
    const isSubscribed = currentUser.subscriptions.some(sub => sub.workshopId === workshop.id && sub.isApproved !== false);
    if (isSubscribed) {
      handleZoomRedirect(workshop.zoomLink, workshop.id);
    } else {
      showToast(`للانضمام للبث، يرجى الاشتراك في ورشة "${workshop.title}" أولاً.`, 'warning');
      setOpenedWorkshopId(workshop.id);
    }
  };

  const handleRequestConsultation = () => {
    if (!currentUser) {
        setPostLoginRedirect('REQUEST_CONSULTATION');
        openAuthModal({
            isClosable: true,
            showRegister: true,
            loginOnlyTitle: 'لطلب استشارة، يرجى تسجيل الدخول أو إنشاء حساب'
        });
    } else {
        setIsConsultationRequestModalOpen(true);
    }
  };

  const handleClaimGift = () => {
    if (!giftToClaim) return;
    const { pendingGift } = giftToClaim;

    if (!currentUser) {
        setPostLoginRedirect(`#claim-gift/${pendingGift.id}`);
        setGiftToClaim(null); // Close claim modal
        openAuthModal({
            isClosable: true,
            showRegister: true,
            loginOnlyTitle: 'لقبول هديتك، يرجى تسجيل الدخول أو إنشاء حساب'
        });
        return;
    }
    
    // Check if user is already subscribed
    const isAlreadySubscribed = currentUser.subscriptions.some(sub => sub.workshopId === pendingGift.workshopId && sub.status !== SubscriptionStatus.REFUNDED);
    if (isAlreadySubscribed) {
        showToast('أنت مشترك بالفعل في هذه الورشة!', 'warning');
        setGiftToClaim(null);
        window.location.hash = '';
        return;
    }
    
    const result = claimGift(pendingGift.id, currentUser.id);
    if (result.success) {
        showToast('رائع! تمت إضافة الورشة إلى حسابك بنجاح.', 'success');
    } else {
        showToast(result.message || 'حدث خطأ أثناء قبول الهدية.', 'error');
    }
    
    setGiftToClaim(null);
    window.location.hash = '';
  };

  const handleSuccessfulAuth = (user: User) => {
    handleCloseChildModal(closeAuthModal);

    if (postLoginGiftIntent) {
        setGiftModalIntent(postLoginGiftIntent);
        setPostLoginGiftIntent(null);
    } else if (postLoginRedirect === 'REQUEST_CONSULTATION') {
      setIsConsultationRequestModalOpen(true);
    } else if (postLoginRedirect === 'CHECKOUT') {
      setIsProductCheckoutOpen(true);
    } else if (postLoginRedirect === 'PROFILE') {
      handleHeaderNavigate(Page.PROFILE);
    } else if (postLoginRedirect === 'LIVE_STREAM') {
      const liveStreamWorkshop = workshops.find(w => !w.isRecorded && !isWorkshopExpired(w));
      if (liveStreamWorkshop) {
          executeLiveStreamAction(liveStreamWorkshop);
      }
    } else if (typeof postLoginRedirect === 'string' && postLoginRedirect.startsWith('#watch')) {
      window.location.hash = postLoginRedirect;
    } else if (typeof postLoginRedirect === 'string' && postLoginRedirect.startsWith('#claim-gift/')) {
        window.location.hash = postLoginRedirect;
    } else if (postLoginPaymentIntent) {
      setPaymentModalIntent(postLoginPaymentIntent);
    } else {
      if (!parentModal) {
          setIsHubModalOpen(true);
          initialHubShownRef.current = true;
      }
    }
    
    setPostLoginPaymentIntent(null);
    setPostLoginRedirect(null);
  };
  
  const handleHeaderNavigate = (page: Page) => {
      if (page === Page.PROFILE) {
          if (!currentUser) {
              setPostLoginRedirect('PROFILE');
              openAuthModal({ isClosable: true, showRegister: false });
          } else {
              setProfileToView(currentUser);
          }
      } else if (page === Page.REVIEWS) {
          setIsReviewsModalOpen(true);
      } else if (page === Page.PARTNERS) {
          setIsPartnersModalOpen(true);
      } else {
          setCurrentPage(page);
          setWatchingRecording(null);
          window.scrollTo(0, 0);
      }
  };
  
  // Boutique Functions
  const addToCart = (productId: number) => {
    setCart(prevCart => {
      const newCart = new Map(prevCart);
      const currentQuantity = Number(newCart.get(productId) || 0);
      newCart.set(productId, currentQuantity + 1);
      return newCart;
    });
    showToast('تمت إضافة المنتج إلى السلة.', 'success');
  };

  const updateCartQuantity = (productId: number, quantity: number) => {
    setCart(prevCart => {
      const newCart = new Map(prevCart);
      if (quantity > 0) {
        newCart.set(productId, quantity);
      } else {
        newCart.delete(productId);
      }
      return newCart;
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prevCart => {
      const newCart = new Map(prevCart);
      newCart.delete(productId);
      return newCart;
    });
  };

  const handleProductCheckout = () => {
    setParentModal(() => () => setIsBoutiqueModalOpen(true));
    setIsBoutiqueModalOpen(false);

    if (!currentUser) {
        setPostLoginRedirect('CHECKOUT');
        openAuthModal({
            isClosable: true,
            showRegister: true,
            onBack: () => handleCloseChildModal(closeAuthModal),
            loginOnlyTitle: 'يجب التسجيل للمتابعة إلى الدفع'
        });
    } else {
        setIsProductCheckoutOpen(true);
    }
  };

  const handleProductCheckoutLoginRequest = () => {
    if (!parentModal) {
        setParentModal(() => () => setIsProductCheckoutOpen(true));
    }
    setIsProductCheckoutOpen(false);
    
    setPostLoginRedirect('CHECKOUT');
    openAuthModal({
        isClosable: true,
        showRegister: true,
        onBack: () => handleCloseChildModal(closeAuthModal),
        loginOnlyTitle: 'يجب التسجيل للمتابعة إلى الدفع'
    });
  };
  
  const handleCardPaymentConfirmForOrder = () => {
    if (!currentUser) return;
    
    const orderProducts = Array.from(cart.entries()).map(([productId, quantity]) => {
        const product = products.find(p => p.id === productId);
        return { productId, quantity, price: product?.price || 0 };
    });
    const subtotal = orderProducts.reduce((sum: number, item) => sum + (item.price * item.quantity), 0);
    const taxAmount = subtotal * 0.05;
    const totalAmount = subtotal + taxAmount;
    
    const orderData: Omit<Order, 'id' | 'userId' | 'status' | 'orderDate'> = {
        products: orderProducts,
        totalAmount,
        taxAmount,
    };
    
    placeOrder(currentUser.id, orderData, OrderStatus.COMPLETED);
    
    handleCloseChildModal(() => setIsProductCheckoutOpen(false));
    setCart(new Map());
    showToast('تمت عملية الدفع بنجاح! طلبك قيد التجهيز.', 'success');
  };

  const handleConfirmProductOrder = () => {
    if (!currentUser) return;
    const orderProducts = Array.from(cart.entries()).map(([productId, quantity]) => {
        const product = products.find(p => p.id === productId);
        return { productId, quantity, price: product?.price || 0 };
    });
    const subtotal = orderProducts.reduce((sum: number, item) => sum + (item.price * item.quantity), 0);
    const taxAmount = subtotal * 0.05;
    const totalAmount = subtotal + taxAmount;
    
    const order: Omit<Order, 'id' | 'userId' | 'status' | 'orderDate'> = {
        products: orderProducts,
        totalAmount,
        taxAmount,
    };
    
    placeOrder(currentUser.id, order);
    handleCloseChildModal(() => setIsProductCheckoutOpen(false));
    setCart(new Map());
    showToast('تم تسجيل طلبك وهو قيد المراجعة. يرجى إرسال إثبات التحويل عبر الواتساب.');
  };

  const handleScrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const handleLiveStreamLoginRequest = () => {
    const liveStreamWorkshop = workshops.find(w => !w.isRecorded && !isWorkshopExpired(w));
    if (!liveStreamWorkshop) {
      showToast('لا توجد ورشات مباشرة قادمة حالياً.', 'warning');
      return;
    }

    if (!currentUser) {
        setPostLoginRedirect('LIVE_STREAM');
        openAuthModal({ isClosable: true, showRegister: false, loginOnlyTitle: 'يجب تسجيل الدخول للانضمام للبث' });
        return;
    }
    
    executeLiveStreamAction(liveStreamWorkshop);
  };
  
  const handleHubNavigation = (target: 'new' | 'recorded' | 'profile' | 'live') => {
    setIsHubModalOpen(false);
  
    if (target === 'new') {
      setCurrentPage(Page.WORKSHOPS);
      setTimeout(() => handleScrollToSection('workshops_section'), 100);
    } else {
      if (currentUser) {
        if (target === 'profile') {
          handleHeaderNavigate(Page.PROFILE);
        } else if (target === 'live') {
          handleLiveStreamLoginRequest();
        }
      } else { // Guest user
        if (target === 'profile' || target === 'live') {
          const redirect = target === 'profile' ? 'PROFILE' : 'LIVE_STREAM';
          setPostLoginRedirect(redirect);
          
          openAuthModal({
            isClosable: false,
            onBack: () => {
              closeAuthModal();
              setIsHubModalOpen(true);
            },
            showRegister: false,
            loginOnlyTitle: 'تسجيل الدخول مطلوب للمتابعة',
          });
        }
      }
    }
  };
  
  const openFullAuthModal = () => openAuthModal({ isClosable: true, showRegister: true });
  const handleZoomRedirect = (zoomLink: string, workshopId: number) => {
    if (currentUser) {
        markAttendance(currentUser.id, workshopId);
    }
    trackEvent('zoom_redirect', { workshopId }, currentUser || undefined);
    setZoomRedirectModalState({ isOpen: true, zoomLink });
  };
  const handleOpenWorkshopDetails = (workshopId: number | null) => { setOpenedWorkshopId(workshopId); };
  
  const handlePaymentLoginRequest = (method: 'CARD' | 'BANK_TRANSFER') => {
    if (!paymentModalIntent) return;
    setPostLoginPaymentIntent({ ...paymentModalIntent, requestedMethod: method });
    
    // Auth modal is now a child of the payment modal's parent (e.g. WorkshopDetails)
    setPaymentModalIntent(null);
    openAuthModal({
        isClosable: true,
        showRegister: true,
        loginOnlyTitle: 'للاشتراك، يرجى تسجيل الدخول أو إنشاء حساب',
        onBack: () => handleCloseChildModal(closeAuthModal)
    });
  };
  
  const handleEnrollmentRequest = (workshop: Workshop, selectedPackage: Package | null) => {
    const intent: PaymentIntent = { type: 'workshop', item: workshop, pkg: selectedPackage || undefined };
    const parentWorkshopId = workshop.id;

    setParentModal(() => () => setOpenedWorkshopId(parentWorkshopId));
    setOpenedWorkshopId(null);
    
    if (!currentUser) {
        setPostLoginPaymentIntent(intent);
        openAuthModal({
            isClosable: true,
            showRegister: true,
            loginOnlyTitle: 'للاشتراك، يرجى تسجيل الدخول أو إنشاء حساب',
            onBack: () => handleCloseChildModal(closeAuthModal)
        });
    } else {
        setPaymentModalIntent(intent);
    }
  };
  
  const handleGiftRequest = (workshop: Workshop, selectedPackage: Package | null) => {
    const parentWorkshopId = workshop.id;
    setParentModal(() => () => setOpenedWorkshopId(parentWorkshopId));
    setOpenedWorkshopId(null);

    if (!currentUser) {
        setPostLoginGiftIntent({ workshop, pkg: selectedPackage });
        openAuthModal({
            isClosable: true,
            showRegister: true,
            loginOnlyTitle: 'لإهداء ورشة، يرجى تسجيل الدخول أولاً',
            onBack: () => handleCloseChildModal(closeAuthModal)
        });
        return;
    }
    setGiftModalIntent({ workshop, pkg: selectedPackage });
  };

  const handleProceedWithGiftPayment = (details: { recipientName: string, recipientWhatsapp: string, giftMessage: string, totalAmount: number }) => {
    if (!giftModalIntent) return;
    setGiftModalIntent(null);
    setTimeout(() => {
        setPaymentModalIntent({
            type: 'gift',
            item: giftModalIntent.workshop,
            pkg: giftModalIntent.pkg || undefined,
            ...details
        });
    }, 300);
  };

  const handleConsultationPaymentRequest = (consultation: ConsultationRequest) => {
    const parentUser = profileToView;
    if (!parentUser) return;
    
    setParentModal(() => () => setProfileToView(parentUser));
    setProfileToView(null);
    setTimeout(() => {
        setPaymentModalIntent({ type: 'consultation', item: consultation });
    }, 300);
  };

  const handleCardPaymentSubmit = () => {
    if (!paymentModalIntent) return;

    if (paymentModalIntent.type === 'workshop') {
      if (!currentUser) return; // Must be logged in for workshop
      const workshop = paymentModalIntent.item as Workshop;
      const pkg = paymentModalIntent.pkg;
      const pricePaid = pkg?.discountPrice ?? pkg?.price ?? workshop.price ?? 0;
      
      addSubscription(
          currentUser!.id, 
          { 
              workshopId: workshop.id, 
              packageId: pkg?.id, 
              paymentMethod: 'LINK', 
              pricePaid: pricePaid,
              attendanceType: pkg?.attendanceType, 
          }, 
          true, // isApproved
          true  // sendWhatsApp
      );
      
      showToast('تم الاشتراك بنجاح! يمكنك الآن الوصول للورشة من ملفك الشخصي.', 'success');

    } else if (paymentModalIntent.type === 'consultation') {
      if (!currentUser) return; // Must be logged in
      const consultation = paymentModalIntent.item as ConsultationRequest;
      updateConsultationRequest(consultation.id, { status: 'PAID', paymentMethod: 'CARD' });
      showToast('تم دفع رسوم الاستشارة بنجاح.');
    } else if (paymentModalIntent.type === 'gift') {
      if (!currentUser) return;
      const giftIntent = paymentModalIntent as GiftPaymentIntent;
      const newGift = addPendingGift({
          workshopId: giftIntent.item.id,
          packageId: giftIntent.pkg?.id,
          attendanceType: giftIntent.pkg?.attendanceType,
          pricePaid: giftIntent.totalAmount,
          gifterName: currentUser.fullName,
          gifterPhone: currentUser.phone,
          gifterEmail: currentUser.email,
          gifterUserId: currentUser.id,
          giftMessage: giftIntent.giftMessage,
          recipientName: giftIntent.recipientName,
          recipientWhatsapp: giftIntent.recipientWhatsapp,
      });
      const giftLink = `${window.location.origin}${window.location.pathname}#claim-gift/${newGift.id}`;
      
      showToast('تم إنشاء رابط الهدية بنجاح!', 'success');
      setTimeout(() => setGiftLinkToShow(giftLink), 300); // Show link modal after payment modal closes
    }
    handleCloseChildModal(() => setPaymentModalIntent(null));
  };

  const handleBankPaymentSubmit = () => {
    if (!paymentModalIntent) return;
    
    if (paymentModalIntent.type === 'workshop') {
        if (!currentUser) return;
        const workshop = paymentModalIntent.item as Workshop;
        enrollWithPendingApproval(workshop.id, paymentModalIntent.pkg?.id, 'BANK', paymentModalIntent.pkg?.attendanceType);
        showToast('تم تسجيل طلبك. يرجى إرسال إثبات التحويل عبر واتساب لتفعيل الاشتراك.');
    } else if (paymentModalIntent.type === 'consultation') {
        if (!currentUser) return;
        const consultation = paymentModalIntent.item as ConsultationRequest;
        updateConsultationRequest(consultation.id, { status: 'PENDING_PAYMENT', paymentMethod: 'BANK_TRANSFER' });
        showToast('تم تسجيل طلبك. يرجى إرسال إثبات التحويل عبر واتساب لتفعيل الاشتراك.');
    }
    handleCloseChildModal(() => setPaymentModalIntent(null));
  };

  const handleViewRecommendedWorkshop = (workshopId: number) => { 
      const parentUser = profileToView;
      if (!parentUser) return;

      setParentModal(() => () => setProfileToView(parentUser));
      setProfileToView(null); 
      setOpenedWorkshopId(workshopId);
  };

  const handleViewUserProfile = (user: User) => setProfileToView(user);

  const handleAdminClick = () => {
    setAdminPanelEverOpened(true);
    setIsAdminPanelOpen(true);
  };
  const handleCollapseAdminPanel = () => setIsAdminPanelOpen(false);
  const handleExpandAdminPanel = () => setIsAdminPanelOpen(true);
  const handleCloseAdminPanel = () => {
    setIsAdminPanelOpen(false);
    setAdminPanelEverOpened(false); // Reset so the FAB doesn't show
  };
  
  const paymentDetails = useMemo(() => {
    if (!paymentModalIntent) return null;

    if (paymentModalIntent.type === 'gift') {
        const giftIntent = paymentModalIntent as GiftPaymentIntent;
        return {
            title: `هدية: ${giftIntent.item.title}`,
            packageName: `إلى: ${giftIntent.recipientName}`,
            amount: giftIntent.totalAmount
        };
    }
    
    if (paymentModalIntent.type === 'workshop') {
        const workshop = paymentModalIntent.item as Workshop;
        const pkg = paymentModalIntent.pkg;
        return {
            title: workshop.title,
            packageName: pkg?.name,
            amount: pkg?.discountPrice ?? pkg?.price ?? workshop.price ?? 0
        };
    } else { // consultation
        const consultation = paymentModalIntent.item as ConsultationRequest;
        return {
            title: `استشارة خاصة: ${consultation.subject.substring(0, 30)}...`,
            amount: consultation.fee || 0
        };
    }
  }, [paymentModalIntent]);
  
  const invoiceWorkshop = invoiceToShow ? workshops.find(w => w.id === invoiceToShow.subscription.workshopId) : null;

  if (appState === 'intro') return <IntroAnimation />;

  return (
    <div className="starry-background bg-theme-gradient h-screen text-slate-200 overflow-hidden">
        <div className="h-full overflow-y-auto">
            <Header 
              onLoginClick={openFullAuthModal} 
              onNavigate={handleHeaderNavigate}
              onScrollToSection={handleScrollToSection}
              onShowVideo={() => { setIsVideoModalOpen(true); }}
              onShowPhotoAlbum={() => { setIsPhotoAlbumModalOpen(true); }}
              onShowInstagram={() => { setIsInstagramModalOpen(true); }}
              isMobileMenuOpen={isMobileMenuOpen}
              setIsMobileMenuOpen={setIsMobileMenuOpen}
              onBoutiqueClick={() => setIsBoutiqueModalOpen(true)}
              onRequestConsultationClick={handleRequestConsultation}
            />
            <main>
              {currentPage === Page.WORKSHOPS && !watchingRecording && (
                <WorkshopsPage 
                  onLiveStreamLoginRequest={handleLiveStreamLoginRequest} 
                  onScrollToSection={handleScrollToSection} 
                  onOpenWorkshopDetails={handleOpenWorkshopDetails} 
                  onZoomRedirect={handleZoomRedirect}
                />
              )}
              {watchingRecording && (
                <WatchPage 
                  workshop={watchingRecording.workshop}
                  recording={watchingRecording.recording}
                  onBack={() => {
                    setWatchingRecording(null);
                    window.location.hash = '';
                    if(currentUser) setProfileToView(currentUser);
                  }}
                />
              )}
            </main>
            <Footer onAdminClick={handleAdminClick} />
        </div>
        
        {/* Fixed position components */}
        <WhatsAppButton />
        <MusicPlayer />
        <Chatbot />

        {/* Modals */}
        <AuthModal isOpen={authModalConfig.isOpen} onClose={() => handleCloseChildModal(closeAuthModal)} onSuccess={handleSuccessfulAuth} isClosable={authModalConfig.isClosable} showRegisterView={authModalConfig.showRegister} onBack={authModalConfig.onBack} loginOnlyTitle={authModalConfig.loginOnlyTitle} loginButtonText={authModalConfig.loginButtonText} />
        <NavigationHubModal isOpen={isHubModalOpen} userFullName={currentUser?.fullName} onNavigate={handleHubNavigation} />
        <VideoModal isOpen={isVideoModalOpen} onClose={() => setIsVideoModalOpen(false)} />
        <PhotoAlbumModal isOpen={isPhotoAlbumModalOpen} onClose={() => setIsPhotoAlbumModalOpen(false)} />
        <InstagramModal isOpen={isInstagramModalOpen} onClose={() => setIsInstagramModalOpen(false)} />
        <ReviewsModal isOpen={isReviewsModalOpen} onClose={() => setIsReviewsModalOpen(false)} />
        <PartnersModal isOpen={isPartnersModalOpen} onClose={() => setIsPartnersModalOpen(false)} />
        <ConsultationRequestModal
          isOpen={isConsultationRequestModalOpen}
          onClose={() => setIsConsultationRequestModalOpen(false)}
          onSuccess={() => {
              setIsConsultationRequestModalOpen(false);
              showToast('تم إرسال طلبك بنجاح! سيتم التواصل معك قريباً.', 'success');
          }}
        />
        
        {openedWorkshopId && <WorkshopDetailsModal workshop={workshops.find(w => w.id === openedWorkshopId)!} onClose={() => handleCloseChildModal(() => setOpenedWorkshopId(null))} onEnrollRequest={handleEnrollmentRequest} onGiftRequest={handleGiftRequest} showToast={showToast} />}
        
        {giftModalIntent && (
          <GiftModal
              workshop={giftModalIntent.workshop}
              selectedPackage={giftModalIntent.pkg}
              onClose={() => handleCloseChildModal(() => setGiftModalIntent(null))}
              onProceedToPayment={handleProceedWithGiftPayment}
          />
        )}
        
        {paymentModalIntent && paymentDetails && (
          <PaymentModal
            isOpen={!!paymentModalIntent}
            onClose={() => handleCloseChildModal(() => setPaymentModalIntent(null))}
            itemTitle={paymentDetails.title}
            itemPackageName={paymentDetails.packageName}
            amount={paymentDetails.amount}
            currentUser={currentUser}
            onRequestLogin={handlePaymentLoginRequest}
            paymentType={paymentModalIntent.type}
            onCardPaymentSubmit={handleCardPaymentSubmit}
            onBankPaymentSubmit={handleBankPaymentSubmit}
          />
        )}
        
        {giftLinkToShow && <GiftLinkModal giftLink={giftLinkToShow} onClose={() => setGiftLinkToShow(null)} />}
        {giftToClaim && <ClaimGiftModal pendingGift={giftToClaim.pendingGift} workshop={giftToClaim.workshop} onClose={() => setGiftToClaim(null)} onClaim={handleClaimGift} />}

        <Suspense fallback={null}>
            {profileToView && <ProfilePage isOpen={!!profileToView} onClose={() => setProfileToView(null)} user={profileToView} onZoomRedirect={handleZoomRedirect} onPlayRecording={(workshop, recording) => setPledgeModalState({ isOpen: true, workshop, recording, onConfirm: () => { if (currentUser) { logRecordingView(currentUser.id, workshop.id, recording.url); } setWatchingRecording({ workshop, recording }); setProfileToView(null); setPledgeModalState({ isOpen: false, workshop: null, recording: null, onConfirm: () => {} }); } })} onViewAttachment={setViewingAttachment} onViewRecommendedWorkshop={handleViewRecommendedWorkshop} showToast={showToast} onPayForConsultation={handleConsultationPaymentRequest} onViewInvoice={setInvoiceToShow} />}
        </Suspense>
        
        {pledgeModalState.isOpen && <RecordingPledgeModal {...pledgeModalState} onClose={() => setPledgeModalState({ isOpen: false, workshop: null, recording: null, onConfirm: () => {} })} />}
        
        {viewingAttachment && <AttachmentViewerModal note={viewingAttachment} onClose={() => setViewingAttachment(null)} />}
        
        {zoomRedirectModalState.isOpen && <ZoomRedirectModal {...zoomRedirectModalState} onClose={() => setZoomRedirectModalState({ isOpen: false, zoomLink: '' })} />}

        {toast.isVisible && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

        {emailPreview && <TestEmailViewerModal isOpen={!!emailPreview} onClose={clearEmailPreview} title={emailPreview.title} subject={emailPreview.subject} messageHtml={emailPreview.messageHtml} />}

        {invoiceToShow && invoiceWorkshop && (
          <InvoiceModal
            isOpen={true}
            onClose={() => setInvoiceToShow(null)}
            user={invoiceToShow.user}
            subscription={invoiceToShow.subscription}
            workshop={invoiceWorkshop}
          />
        )}

        <BoutiqueModal isOpen={isBoutiqueModalOpen} onClose={() => setIsBoutiqueModalOpen(false)} cart={cart} onAddToCart={addToCart} updateCartQuantity={updateCartQuantity} removeFromCart={removeFromCart} onCheckout={handleProductCheckout} />
        {isProductCheckoutOpen && <ProductCheckoutModal isOpen={isProductCheckoutOpen} onClose={() => handleCloseChildModal(() => setIsProductCheckoutOpen(false))} cart={cart} onConfirm={handleConfirmProductOrder} onCardPaymentConfirm={handleCardPaymentConfirmForOrder} onRequestLogin={handleProductCheckoutLoginRequest} currentUser={currentUser} />}

        <Suspense fallback={null}>
            {adminPanelEverOpened && (
              <AdminPage 
                isOpen={isAdminPanelOpen} 
                onClose={handleCloseAdminPanel}
                onCollapse={handleCollapseAdminPanel}
                showToast={showToast}
                onViewUserProfile={handleViewUserProfile}
                onViewInvoice={setInvoiceToShow}
                isAdminAuthenticated={isAdminAuthenticated}
                onLoginSuccess={() => setIsAdminAuthenticated(true)}
              />
            )}
        </Suspense>
         {!isAdminPanelOpen && adminPanelEverOpened && (
            <button
                onClick={handleExpandAdminPanel}
                className="fixed bottom-24 left-6 z-50 bg-fuchsia-600/80 backdrop-blur-md text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform"
                title="Open Admin Panel"
            >
                <CogIcon className="w-8 h-8"/>
            </button>
        )}
    </div>
  );
};

export default App;
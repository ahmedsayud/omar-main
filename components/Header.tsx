import React, { useState, useEffect, useRef } from 'react';
import { Page } from '../types';
import { CloseIcon, BellIcon, HomeIcon, UserCircleIcon, VideoIcon, AcademicCapIcon, CollectionIcon, InstagramIcon, ChevronDownIcon, ChatBubbleIcon, LoginIcon, ArrowLeftOnRectangleIcon, ShoppingCartIcon, Squares2X2Icon, UsersIcon, ChatBubbleLeftRightIcon, StarIcon, MenuIcon } from './icons';
import { useUser } from '../context/UserContext';
import NotificationsPanel from './NotificationsPanel';

interface HeaderProps {
  onLoginClick: () => void;
  onNavigate: (page: Page) => void;
  onScrollToSection: (sectionId: string) => void;
  onShowVideo: () => void;
  onShowPhotoAlbum: () => void;
  onShowInstagram: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  onBoutiqueClick: () => void;
  onRequestConsultationClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onLoginClick, onNavigate, onScrollToSection, onShowVideo, onShowPhotoAlbum, onShowInstagram, isMobileMenuOpen, setIsMobileMenuOpen, onBoutiqueClick, onRequestConsultationClick }) => {
  const { currentUser: user, logout: onLogout, notifications, drhopeData, markNotificationsAsRead } = useUser();
  const [isExploreMenuOpen, setIsExploreMenuOpen] = useState(false);
  const [isNotificationsPanelOpen, setIsNotificationsPanelOpen] = useState(false);
  const [isMobileNotificationsOpen, setIsMobileNotificationsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const desktopNotificationContainerRef = useRef<HTMLDivElement>(null);
  
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (window.innerWidth >= 768 && desktopNotificationContainerRef.current && !desktopNotificationContainerRef.current.contains(event.target as Node)) {
        setIsNotificationsPanelOpen(false);
      }
    };

    if (isNotificationsPanelOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationsPanelOpen]);

  const handleCloseMobileMenu = () => setIsMobileMenuOpen(false);

  const handleMobileLinkClick = (action: () => void) => {
    action();
    handleCloseMobileMenu();
  }
  
  const handleNotificationsToggle = () => {
      handleCloseMobileMenu();
      const willOpen = !isNotificationsPanelOpen;
      if (willOpen && unreadCount > 0) {
        markNotificationsAsRead();
      }
      setIsNotificationsPanelOpen(willOpen);
  }

  const handleMobileNotificationsToggle = () => {
    handleCloseMobileMenu();
    const willOpen = !isMobileNotificationsOpen;
    if(willOpen && unreadCount > 0) {
      markNotificationsAsRead();
    }
    setIsMobileNotificationsOpen(willOpen);
  }

  const handleHamburgerClick = () => {
    setIsNotificationsPanelOpen(false);
    setIsMobileNotificationsOpen(false);
    setIsMobileMenuOpen(true);
  }
  
  const navLinkClasses = "py-2 px-4 rounded-md font-semibold text-slate-200 hover:text-white transition-all duration-300 hover:bg-violet-500/20";
  const primaryButtonClasses = "bg-theme-gradient-btn text-white font-bold py-2 px-5 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-theme-accent shadow-theme-accent-hover border border-transparent hover:border-fuchsia-300/50 text-sm";
  const iconButtonClasses = "p-2 rounded-full text-slate-200 transition-all duration-300 hover:bg-violet-500/20 hover:text-fuchsia-400 transform hover:scale-110";


  const headerLinks = drhopeData.headerLinks || {
    drhope: 'دكتور هوب',
    reviews: 'آراء المشتركات',
    profile: 'ملفي الشخصي',
  };

  const dropdownItemClasses = "block px-4 py-2.5 text-sm text-slate-200 hover:text-white hover:bg-violet-500/20 cursor-pointer transition-colors duration-200";

  const LogoButton = () => (
    <button
      onClick={() => onNavigate(Page.WORKSHOPS)}
      className="group w-16 h-16 md:w-20 md:h-20 flex items-center justify-center bg-white/5 rounded-full text-xl font-bold text-fuchsia-400 tracking-wider transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-fuchsia-400 focus:ring-offset-2 focus:ring-offset-slate-900 shadow-lg hover:shadow-xl hover:shadow-fuchsia-500/40"
      aria-label="الصفحة الرئيسية"
    >
      {drhopeData.logoUrl ? (
        <img src={drhopeData.logoUrl} alt="Nawaya Logo" className="w-full h-full object-cover rounded-full transition-transform duration-300 group-hover:rotate-6" />
      ) : (
        <span>NAWAYA</span>
      )}
    </button>
  );

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${isScrolled ? 'bg-slate-950 backdrop-blur-xl shadow-2xl' : 'bg-gradient-to-b from-black/30 to-transparent'}`}>
        <nav className="container mx-auto px-4 sm:px-6 h-24 grid grid-cols-3 items-center">
          
          {/* Left section */}
          <div className="flex justify-start">
            <div className="md:hidden">
              <button onClick={handleHamburgerClick} className="group p-2 rounded-md text-slate-200 transition-all duration-300 hover:bg-violet-500/20 hover:text-fuchsia-400 transform hover:scale-110">
                <MenuIcon className="h-6 w-6 transition-transform duration-300 group-hover:rotate-3" />
              </button>
            </div>
            <div className="hidden md:block">
              <LogoButton />
            </div>
          </div>

          {/* Center section */}
          <div className="flex justify-center">
            <div className="md:hidden">
              <LogoButton />
            </div>
            <div className="hidden md:flex items-center justify-center gap-x-8">
              <div className="relative group">
                <button className={`${navLinkClasses} flex items-center gap-x-1`}>
                  <span>دكتور هوب</span>
                  <ChevronDownIcon className="w-4 h-4 transition-transform group-hover:rotate-180" />
                </button>
                <div className="absolute top-full left-1/2 -translate-x-1/2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transform transition-all duration-300 ease-in-out group-hover:translate-y-2 translate-y-4 bg-theme-gradient backdrop-blur-2xl rounded-lg shadow-2xl mt-2 p-2 w-[480px] border border-violet-500/40 z-10 ring-1 ring-black/5">
                  <div className="grid grid-cols-2 gap-2">
                    <a onClick={onShowVideo} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <AcademicCapIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">من هي دكتور هوب</span>
                        <span className="text-xs text-slate-400 block">تعرفي على مسيرتها ورؤيتها</span>
                      </div>
                    </a>
                     <a onClick={onShowPhotoAlbum} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <CollectionIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">ألبوم الصور</span>
                        <span className="text-xs text-slate-400 block">لحظات من ورشاتنا وفعالياتنا</span>
                      </div>
                    </a>
                    <a onClick={onShowInstagram} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <InstagramIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">بثوث انستجرام</span>
                        <span className="text-xs text-slate-400 block">شاهدي البثوث المباشرة والمسجلة</span>
                      </div>
                    </a>
                     <a onClick={onRequestConsultationClick} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <ChatBubbleIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">طلب استشارة</span>
                        <span className="text-xs text-slate-400 block">جلسة خاصة لمساعدتك على النمو</span>
                      </div>
                    </a>
                    <a onClick={onBoutiqueClick} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <ShoppingCartIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">البوتيك</span>
                        <span className="text-xs text-slate-400 block">منتجات مختارة لدعم رحلتك</span>
                      </div>
                    </a>
                     <a onClick={() => onNavigate(Page.REVIEWS)} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <ChatBubbleLeftRightIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">{headerLinks.reviews}</span>
                        <span className="text-xs text-slate-400 block">ماذا قالت المشاركات عن تجربتهن</span>
                      </div>
                    </a>
                     <a onClick={() => onNavigate(Page.PARTNERS)} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-violet-500/20 cursor-pointer transition-colors duration-200">
                      <UsersIcon className="w-6 h-6 text-fuchsia-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" />
                      <div>
                        <span className="font-bold text-white text-sm">شركاء النجاح</span>
                        <span className="text-xs text-slate-400 block">من يدعمنا في رحلة العطاء</span>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
              
              {user && (
                <button onClick={() => onNavigate(Page.PROFILE)} className={navLinkClasses}>
                  {headerLinks.profile}
                </button>
              )}
            </div>
          </div>
          
          {/* Right section */}
          <div className="flex justify-end">
            <div className="flex items-center gap-x-2 md:gap-x-5">
              <div className="relative" ref={desktopNotificationContainerRef}>
                <button onClick={handleNotificationsToggle} className={`hidden md:inline-flex ${iconButtonClasses} relative group`}>
                    <BellIcon className="w-6 h-6 transition-transform duration-300 group-hover:rotate-12"/>
                    {unreadCount > 0 && (
                        <span className="absolute top-0 right-0 block h-2.5 w-2.5 rounded-full bg-fuchsia-500 ring-2 ring-slate-950"></span>
                    )}
                </button>
                 <button onClick={handleMobileNotificationsToggle} className={`md:hidden ${iconButtonClasses} relative group`}>
                    <BellIcon className="w-6 h-6 transition-transform duration-300 group-hover:rotate-12"/>
                    {unreadCount > 0 && (
                        <span className="absolute top-0 right-0 block h-2.5 w-2.5 rounded-full bg-fuchsia-500 ring-2 ring-slate-950"></span>
                    )}
                </button>
                {isNotificationsPanelOpen && <div className="hidden md:block"><NotificationsPanel onClose={() => setIsNotificationsPanelOpen(false)} /></div>}
              </div>
               <div className="hidden md:flex">
                {user ? (
                      <button onClick={onLogout} className={`${primaryButtonClasses} group flex items-center gap-x-2`}>
                          <ArrowLeftOnRectangleIcon className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1" />
                          <span>خروج</span>
                      </button>
                  ) : (
                    <button onClick={onLoginClick} className={`${primaryButtonClasses} group flex items-center gap-x-2`}>
                      <LoginIcon className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                      <span>تسجيل الدخول / إنشاء حساب</span>
                    </button>
                  )}
               </div>
            </div>
          </div>

        </nav>
        <div
            className={`absolute bottom-0 left-0 right-0 h-px transition-opacity duration-300 ${isScrolled ? 'opacity-100' : 'opacity-20'}`}
            style={{
              background: 'linear-gradient(to right, transparent, var(--color-accent), var(--color-primary), transparent)',
              backgroundSize: '200% auto',
              animation: 'glowing-line-move 3s linear infinite',
            }}
        />
      </header>
      
      {/* Main Mobile Menu */}
      {isMobileMenuOpen && (
        <div 
            className="fixed inset-0 bg-black/60 z-40 md:hidden" 
            onClick={handleCloseMobileMenu}
            aria-hidden="true"
        ></div>
      )}
      <div 
        className={`fixed top-0 right-0 h-full w-4/5 max-w-sm bg-theme-gradient backdrop-blur-2xl shadow-2xl z-50 transform transition-transform duration-300 ease-in-out md:hidden ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex justify-between items-center p-4 border-b border-violet-500/30">
          <h2 className="text-lg font-bold text-fuchsia-400">القائمة</h2>
          <button 
            onClick={handleCloseMobileMenu} 
            className="group p-2 rounded-full text-slate-300 hover:bg-white/20"
            aria-label="إغلاق القائمة"
          >
            <CloseIcon className="w-6 h-6 transition-transform duration-300 group-hover:rotate-90" />
          </button>
        </div>
        <nav className="p-4 space-y-2">
            <div>
                <button 
                    onClick={() => setIsExploreMenuOpen(!isExploreMenuOpen)}
                    className="group w-full flex justify-between items-center px-4 py-3 rounded-md text-base font-medium text-slate-200 hover:text-white hover:bg-violet-500/50 cursor-pointer transition-colors"
                >
                    <span className="flex items-center gap-x-4">
                        <Squares2X2Icon className="w-6 h-6 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" />
                        <span>دكتور هوب</span>
                    </span>
                    <ChevronDownIcon className={`h-5 w-5 transition-transform duration-300 group-hover:scale-125 ${isExploreMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isExploreMenuOpen ? 'max-h-96' : 'max-h-0'}`}>
                    <div className="pr-4 pt-2 space-y-1">
                        <a onClick={() => handleMobileLinkClick(onShowVideo)} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <VideoIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1"/> <span>من هي دكتور هوب</span>
                        </a>
                        <a onClick={() => handleMobileLinkClick(onShowPhotoAlbum)} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <CollectionIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1"/><span>عرض البوم صور</span>
                        </a>
                        <a onClick={() => handleMobileLinkClick(onShowInstagram)} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                        <InstagramIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1"/> <span>بثوث انستجرام</span>
                        </a>
                        <div className="h-px bg-violet-500/20 my-2"></div>
                        <a onClick={() => handleMobileLinkClick(onRequestConsultationClick)} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <ChatBubbleIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" /> <span>طلب استشارة</span>
                        </a>
                        <a onClick={() => handleMobileLinkClick(onBoutiqueClick)} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <ShoppingCartIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" /> <span>البوتيك</span>
                        </a>
                        <a onClick={() => handleMobileLinkClick(() => onNavigate(Page.REVIEWS))} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <ChatBubbleLeftRightIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" /> <span>{headerLinks.reviews}</span>
                        </a>
                        <a onClick={() => handleMobileLinkClick(() => onNavigate(Page.PARTNERS))} className="group flex items-center gap-x-3 px-4 py-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-violet-500/30 cursor-pointer transition-colors">
                            <UsersIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" /> <span>شركاء النجاح</span>
                        </a>
                    </div>
                </div>
            </div>

            {user && (
              <a onClick={() => handleMobileLinkClick(() => onNavigate(Page.PROFILE))} className="group flex items-center gap-x-4 px-4 py-3 rounded-md text-base font-medium text-slate-200 hover:text-white hover:bg-violet-500/50 cursor-pointer transition-colors">
                  <UserCircleIcon className="w-6 h-6 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" />
                  <span>{headerLinks.profile}</span>
              </a>
            )}
            
            <div className="border-t border-violet-500/20 pt-2 mt-2 space-y-2">
                {user ? (
                    <a onClick={() => handleMobileLinkClick(onLogout)} className="group flex items-center gap-x-4 px-4 py-3 rounded-md text-base font-medium text-slate-200 hover:text-white hover:bg-violet-500/50 cursor-pointer transition-colors">
                        <ArrowLeftOnRectangleIcon className="w-6 h-6 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" />
                        <span>خروج</span>
                    </a>
                ) : (
                    <a onClick={() => handleMobileLinkClick(onLoginClick)} className="group flex items-center gap-x-4 px-4 py-3 rounded-md text-base font-medium text-slate-200 hover:text-white hover:bg-violet-500/50 cursor-pointer transition-colors">
                        <LoginIcon className="w-6 h-6 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-1" />
                        <span>تسجيل الدخول / إنشاء حساب</span>
                    </a>
                )}
            </div>
        </nav>
      </div>
      
      {/* Mobile Notifications Panel */}
      {isMobileNotificationsOpen && (
        <div 
            className="fixed inset-0 bg-black/60 z-40 md:hidden" 
            onClick={() => setIsMobileNotificationsOpen(false)}
            aria-hidden="true"
        ></div>
      )}
      <div 
        className={`fixed top-0 right-0 h-full w-4/5 max-w-sm bg-theme-gradient backdrop-blur-2xl shadow-2xl z-50 transform transition-transform duration-300 ease-in-out md:hidden ${isMobileNotificationsOpen ? 'translate-x-0' : 'translate-x-full'}`}
        role="dialog"
        aria-modal="true"
      >
        <NotificationsPanel onClose={() => setIsMobileNotificationsOpen(false)} isMobile={true} />
      </div>
    </>
  );
};

export default Header;
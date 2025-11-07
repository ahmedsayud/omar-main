import React from 'react';
import { useAdminTranslation } from '../pages/admin/AdminTranslationContext';
import { 
    UsersIcon, 
    AcademicCapIcon, 
    SwitchIcon, 
    DocumentTextIcon, 
    ReceiptTaxIcon, 
    ChartBarIcon, 
    PaperAirplaneIcon, 
    LinkIcon,
    ArchiveBoxIcon,
    ArrowCircleDownIcon,
    CloseIcon,
    GlobeAltIcon,
    ShieldCheckIcon,
} from './icons';

type AdminView = 'users' | 'workshops' | 'transfers' | 'certificates' | 'financialCenter' | 'broadcast' | 'drhope' | 'links' | 'boutiqueManagement' | 'activity';

interface AdminSidebarProps {
  currentView: AdminView;
  setCurrentView: (view: AdminView) => void;
  onClose: () => void;
  onCollapse: () => void;
  onMobileClose?: () => void;
}

const menuItems: { view: AdminView; icon: React.FC<{className?: string}>; labelKey: string }[] = [
    { view: 'users', icon: UsersIcon, labelKey: 'sidebar.userManagement' },
    { view: 'workshops', icon: AcademicCapIcon, labelKey: 'sidebar.workshopManagement' },
    { view: 'transfers', icon: SwitchIcon, labelKey: 'sidebar.subscriptions' },
    { view: 'certificates', icon: DocumentTextIcon, labelKey: 'sidebar.certificates' },
    { view: 'financialCenter', icon: ReceiptTaxIcon, labelKey: 'sidebar.financialCenter' },
    { view: 'links', icon: LinkIcon, labelKey: 'sidebar.generalContent' },
    { view: 'broadcast', icon: PaperAirplaneIcon, labelKey: 'sidebar.broadcast' },
    { view: 'boutiqueManagement', icon: ArchiveBoxIcon, labelKey: 'sidebar.boutiqueManagement' },
    { view: 'activity', icon: ChartBarIcon, labelKey: 'sidebar.userActivity' },
];

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ currentView, setCurrentView, onClose, onCollapse, onMobileClose }) => {
    const { t, language } = useAdminTranslation();

    const buttonClass = (view: AdminView) => `
        group w-full flex items-center gap-x-4 px-4 py-3 rounded-lg text-sm font-bold transition-all duration-200
        ${currentView === view 
            ? `bg-gradient-to-r from-yellow-500/20 to-yellow-500/5 text-yellow-200 ${language === 'ar' ? 'border-r-4' : 'border-l-4'} border-yellow-400` 
            : 'text-slate-300 hover:bg-slate-800 hover:text-yellow-300'
        }
        ${language === 'ar' ? 'text-right' : 'text-left'}
    `;

    return (
        <div className={`w-64 bg-gradient-to-b from-slate-900 to-slate-950 flex-shrink-0 flex flex-col h-full ${language === 'ar' ? 'border-l' : 'border-r'} border-slate-800`}>
            <header className="relative p-4 border-b border-yellow-500/30 flex items-center justify-center gap-x-3">
                <ShieldCheckIcon className="w-7 h-7 text-yellow-400"/>
                <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 to-amber-400 tracking-wider">{t('adminHeader.title')}</h1>
                <button onClick={onMobileClose} className="absolute p-2 -m-2 rounded-full hover:bg-white/10 md:hidden" style={{ [language === 'ar' ? 'left' : 'right']: '1rem' }} title="Close Menu">
                    <CloseIcon className="w-6 h-6"/>
                </button>
            </header>
            <nav className="flex-grow p-3 space-y-1.5 overflow-y-auto">
                {menuItems.map(({ view, icon: Icon, labelKey }) => (
                    <button key={view} onClick={() => setCurrentView(view)} className={buttonClass(view)}>
                        <Icon className="w-6 h-6 flex-shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <span>{t(labelKey)}</span>
                    </button>
                ))}
            </nav>
             <footer className="hidden md:flex p-2 border-t border-slate-800 mt-auto items-center justify-around">
                 <button onClick={onCollapse} className="p-2 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="Collapse Panel"><ArrowCircleDownIcon className="w-6 h-6" /></button>
                 <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="Close Panel"><CloseIcon className="w-6 h-6" /></button>
            </footer>
        </div>
    );
};
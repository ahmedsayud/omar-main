import React, { useState, useMemo, useEffect, useRef, useReducer, ChangeEvent } from 'react';
import { useUser } from '../../context/UserContext';
import { User, Subscription, Workshop, SubscriptionStatus, Package, PendingGift } from '../../types';
import TransferWorkshopModal from '../../components/TransferWorkshopModal';
// FIX: Changed default import of ConfirmationModal to a named import.
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { TrashIcon, RefundIcon, PlusCircleIcon, SwitchIcon, UserCircleIcon, RestoreIcon, CloseIcon, DownloadIcon, ChevronDownIcon, CalendarIcon, CollectionIcon, CheckCircleIcon, PencilIcon, UsersIcon, PrintIcon, CogIcon, EnvelopeIcon, PhoneIcon, WhatsAppIcon, InformationCircleIcon, CreditCardIcon, BanknotesIcon, GiftIcon, ClipboardCopyIcon, ReceiptTaxIcon, ExclamationCircleIcon, TagIcon, GlobeAltIcon, AcademicCapIcon, UserIcon } from '../../components/icons';
// FIX: import isWorkshopExpired to resolve 'Cannot find name' error.
import { formatArabicDate, normalizePhoneNumber, toEnglishDigits, isWorkshopExpired, printHtml } from '../../utils';
import RefundModal from '../../components/RefundModal';
import AddSubscriptionModal from '../../components/AddSubscriptionModal';
import EditSubscriptionModal from '../../components/EditSubscriptionModal';
import TransfersStatsModal from '../../components/TransfersStatsModal';
import RefundsStatsModal from '../../components/RefundsStatsModal';
import DetailedStatsModal from '../../components/DetailedStatsModal';
import RecordingAccessModal from '../../components/RecordingAccessModal';
import { useAdminTranslation } from './AdminTranslationContext';
import ExcelImportModal from '../../components/ExcelImportModal';
import CreditBalancesModal from '../../components/CreditBalancesModal';
import SubscriptionRecordingAccessModal from '../../components/SubscriptionRecordingAccessModal';


declare const XLSX: any;
declare const jspdf: any;
declare const html2canvas: any;

// ====================================================================================
// 1. TYPES AND CONSTANTS
// ====================================================================================

export interface SubscriptionWithDetails {
    user: User;
    subscription: Subscription;
    workshop: Workshop;
    pkg: Package | undefined;
    requiredPrice: number;
    remainingAmount: number;
}

interface TransfersPageProps {
  showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
  onViewUserProfile: (user: User) => void;
  onViewInvoice: (details: { user: User; subscription: Subscription }) => void;
}

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.FC<{ className?: string }>;
    colorClass: string;
    onClick?: () => void;
    badge?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, colorClass, onClick, badge }) => {
    return (
        <button
            onClick={onClick}
            disabled={!onClick}
            className="relative bg-slate-800/50 p-4 rounded-xl border border-slate-700 text-right group transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg hover:shadow-fuchsia-500/10 disabled:cursor-default disabled:hover:transform-none"
        >
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm text-slate-400 font-bold">{title}</p>
                    <p className="text-2xl font-extrabold text-white mt-1">{value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center ${colorClass.replace('text-', 'bg-')}/10`}>
                    <Icon className={`w-6 h-6 ${colorClass}`} />
                </div>
            </div>

            {badge && <span className="absolute top-1.5 right-1.5 block h-2.5 w-2.5 rounded-full bg-yellow-400 ring-2 ring-slate-900"></span>}
        </button>
    );
};


// FIX: Define missing CreditPaymentsModal component.
const CreditPaymentsModal: React.FC<{ isOpen: boolean; onClose: () => void; subscriptions: SubscriptionWithDetails[] }> = ({ isOpen, onClose, subscriptions }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-70 p-4">
            <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-4xl border border-amber-500/80 max-h-[90vh] flex flex-col">
                <header className="p-4 flex justify-between items-center border-b border-amber-500/50 flex-shrink-0">
                    <h2 className="text-xl font-bold text-amber-300">الاشتراكات المدفوعة بالرصيد</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                </header>
                <div className="p-6 overflow-y-auto">
                    <table className="min-w-full text-sm text-white">
                        <thead>
                            <tr className="border-b-2 border-amber-500/30 text-amber-300 uppercase font-bold text-xs">
                                <th className="p-2 text-right">المشترك</th>
                                <th className="p-2 text-right">رقم الهاتف</th>
                                <th className="p-2 text-right">الورشة</th>
                                <th className="p-2 text-center">المبلغ المدفوع (رصيد)</th>
                                <th className="p-2 text-center">تاريخ الاشتراك</th>
                            </tr>
                        </thead>
                        <tbody>
                            {subscriptions.map(({ user, subscription, workshop }) => (
                                <tr key={subscription.id} className="border-b border-slate-800 hover:bg-amber-500/10">
                                    <td className="p-2 text-right font-semibold">{user.fullName}</td>
                                    <td className="p-2 text-right font-mono">{user.phone}</td>
                                    <td className="p-2 text-right">{workshop.title}</td>
                                    <td className="p-2 text-center">{subscription.creditApplied?.toFixed(2) || subscription.pricePaid?.toFixed(2) || 'N/A'}</td>
                                    <td className="p-2 text-center">{formatArabicDate(subscription.activationDate)}</td>
                                </tr>
                            ))}
                            {subscriptions.length === 0 && (
                                <tr><td colSpan={5} className="p-12 text-center">لا توجد اشتراكات مدفوعة بالرصيد.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <style>{`.z-70 { z-index: 70; }`}</style>
        </div>
    );
};


const NotApprovedModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  subscriptions: SubscriptionWithDetails[];
  onApprove: (s: SubscriptionWithDetails) => void;
  onImportClick: () => void;
}> = ({ isOpen, onClose, subscriptions, onApprove, onImportClick }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-70 p-4">
      <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-4xl border border-yellow-500/80 max-h-[90vh] flex flex-col">
        <header className="p-4 flex justify-between items-center border-b border-yellow-500/50 flex-shrink-0">
          <h2 className="text-xl font-bold text-yellow-300">الموافقات المعلقة</h2>
          <div className="flex items-center gap-x-4">
              <button onClick={onImportClick} className="flex items-center gap-x-2 bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-3 rounded-lg text-sm">
                  <DownloadIcon className="w-5 h-5"/>
                  <span>استيراد Excel</span>
              </button>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
          </div>
        </header>
        <div className="p-6 overflow-y-auto">
          <table className="min-w-full text-sm text-white">
            <thead className="border-b-2 border-yellow-500/30 text-yellow-300 uppercase font-bold text-xs">
              <tr className="border-b-2 border-yellow-500/30 text-yellow-300 uppercase font-bold text-xs">
                <th className="p-2 text-right">المشترك</th>
                <th className="p-2 text-right">رقم الهاتف</th>
                <th className="p-2 text-right">الورشة</th>
                <th className="p-2 text-center">تاريخ الطلب</th>
                <th className="p-2 text-center">طريقة الدفع</th>
                <th className="p-2 text-center">الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => (
                <tr key={s.subscription.id} className="border-b border-slate-800 hover:bg-yellow-500/10">
                  <td className="p-2 text-right font-semibold">{s.user.fullName}</td>
                  <td className="p-2 text-right">{s.user.phone}</td>
                  <td className="p-2 text-right">{s.workshop.title}</td>
                  <td className="p-2 text-center">{formatArabicDate(s.subscription.activationDate)}</td>
                  <td className="p-2 text-center">{s.subscription.paymentMethod}</td>
                  <td className="p-2 text-center">
                    <button onClick={() => onApprove(s)} className="py-1 px-3 bg-green-600 hover:bg-green-500 rounded-md text-xs font-bold">موافقة</button>
                  </td>
                </tr>
              ))}
              {subscriptions.length === 0 && (
                <tr><td colSpan={6} className="p-12 text-center">لا توجد موافقات معلقة.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <style>{`.z-70 { z-index: 70; }`}</style>
    </div>
  );
};

const DebtModal: React.FC<{ isOpen: boolean; onClose: () => void; subscriptions: SubscriptionWithDetails[] }> = ({ isOpen, onClose, subscriptions }) => {
    const [selectedWorkshopId, setSelectedWorkshopId] = useState('all');

    const workshopsWithDebts = useMemo(() => {
        const workshopsMap = new Map<number, { id: number; title: string }>();
        subscriptions.forEach(sub => {
            if (!workshopsMap.has(sub.workshop.id)) {
                workshopsMap.set(sub.workshop.id, { id: sub.workshop.id, title: sub.workshop.title });
            }
        });
        return Array.from(workshopsMap.values());
    }, [subscriptions]);

    const filteredDebtors = useMemo(() => {
        if (selectedWorkshopId === 'all') {
            return subscriptions;
        }
        const workshopIdNum = parseInt(selectedWorkshopId, 10);
        return subscriptions.filter(sub => sub.workshop.id === workshopIdNum);
    }, [subscriptions, selectedWorkshopId]);

    const totalDebt = useMemo(() => {
        return filteredDebtors.reduce((sum, sub) => sum + sub.remainingAmount, 0);
    }, [filteredDebtors]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-70 p-4">
            <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-4xl border border-red-500/80 max-h-[90vh] flex flex-col">
                <header className="p-4 flex justify-between items-center border-b border-red-500/50 flex-shrink-0">
                    <h2 className="text-xl font-bold text-red-300">المشتركون المدينون</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                </header>
                <div className="p-4 border-b border-red-500/50 flex-shrink-0 flex flex-col md:flex-row justify-between items-center gap-4">
                     <select
                        value={selectedWorkshopId}
                        onChange={e => setSelectedWorkshopId(e.target.value)}
                        className="w-full md:w-1/2 p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm"
                    >
                        <option value="all">كل الورشات</option>
                        {workshopsWithDebts.map(w => (
                            <option key={w.id} value={w.id.toString()}>{w.title}</option>
                        ))}
                    </select>
                    <div className="text-center bg-black/20 p-2 rounded-lg">
                        <p className="text-sm font-bold text-red-300">إجمالي المديونيات المحددة</p>
                        <p className="text-xl font-bold">{totalDebt.toFixed(2)}</p>
                    </div>
                </div>
                <div className="p-6 overflow-y-auto">
                    <table className="min-w-full text-sm text-white">
                        <thead className="border-b-2 border-red-500/30 text-red-300 uppercase font-bold text-xs">
                            <tr>
                                <th className="p-2 text-right">المشترك</th>
                                <th className="p-2 text-right">رقم الهاتف</th>
                                <th className="p-2 text-right">الورشة</th>
                                <th className="p-2 text-center">المبلغ المتبقي</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDebtors.map(({ user, subscription, workshop, remainingAmount }) => (
                                <tr key={subscription.id} className="border-b border-slate-800 hover:bg-red-500/10">
                                    <td className="p-2 text-right font-semibold">{user.fullName}</td>
                                    <td className="p-2 text-right">{user.phone}</td>
                                    <td className="p-2 text-right">{workshop.title}</td>
                                    <td className="p-2 text-center font-bold text-red-400">{remainingAmount.toFixed(2)}</td>
                                </tr>
                            ))}
                             {filteredDebtors.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-12 text-center text-slate-400">
                                        لا توجد مديونيات تطابق الفلتر المحدد.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <style>{`.z-70 { z-index: 70; }`}</style>
        </div>
    );
};


const paymentMethodColors: Record<string, string> = {
    'BANK': 'bg-blue-500/20 text-blue-300', 'LINK': 'bg-green-500/20 text-green-300', 'GIFT': 'bg-purple-500/20 text-purple-300', 'CREDIT': 'bg-amber-500/20 text-amber-300',
};

const statusColors: Record<SubscriptionStatus, string> = {
    [SubscriptionStatus.ACTIVE]: 'bg-green-500/20 text-green-300', [SubscriptionStatus.TRANSFERRED]: 'bg-blue-500/20 text-blue-300', [SubscriptionStatus.REFUNDED]: 'bg-red-500/20 text-red-300', [SubscriptionStatus.PENDING]: 'bg-yellow-500/20 text-yellow-300',
};

const statusNames: Record<SubscriptionStatus, string> = {
    [SubscriptionStatus.ACTIVE]: 'نشط', [SubscriptionStatus.TRANSFERRED]: 'محول', [SubscriptionStatus.REFUNDED]: 'مسترد', [SubscriptionStatus.PENDING]: 'قيد الانتظار',
};

const ITEMS_PER_PAGE = 50;

type ActiveTab = 'all' | 'trash';
type ModalType = 'transfer' | 'refund' | 'edit' | 'add' | 'notApproved' | 'statsTransfers' | 'statsRefunds' | 'statsDetailed' | 'recordingAccess' | 'confirmation' | 'creditPayments' | 'creditBalances' | 'excelImport' | 'subscriptionRecordingAccess' | 'debt';

interface ConfirmationState {
    title: string;
    message: string;
    onConfirm: () => void;
}

interface State {
    activeTab: ActiveTab;
    searchTerm: string;
    workshopFilter: string;
    secondaryFilter: string;
    currentPage: number;
    isExportMenuOpen: boolean;
    activeModals: Set<ModalType>;
    modalPayloads: { [key: string]: any };
    confirmationState: ConfirmationState | null;
}

type Action =
    | { type: 'SET_TAB'; payload: ActiveTab }
    | { type: 'SET_SEARCH'; payload: string }
    | { type: 'SET_WORKSHOP_FILTER'; payload: string }
    | { type: 'SET_SECONDARY_FILTER'; payload: string }
    | { type: 'SET_PAGE'; payload: number }
    | { type: 'SET_EXPORT_MENU'; payload: boolean }
    | { type: 'OPEN_MODAL'; payload: { type: ModalType; data?: any } }
    | { type: 'CLOSE_MODAL'; payload: ModalType }
    | { type: 'SHOW_CONFIRMATION'; payload: ConfirmationState };

const initialState: State = {
    activeTab: 'all',
    searchTerm: '',
    workshopFilter: 'all',
    secondaryFilter: 'all',
    currentPage: 1,
    isExportMenuOpen: false,
    activeModals: new Set(),
    modalPayloads: {},
    confirmationState: null,
};

function reducer(state: State, action: Action): State {
    switch (action.type) {
        case 'SET_TAB':
            return { ...state, activeTab: action.payload, currentPage: 1, searchTerm: '', workshopFilter: 'all', secondaryFilter: 'all' };
        case 'SET_SEARCH':
            return { ...state, searchTerm: action.payload, currentPage: 1 };
        case 'SET_WORKSHOP_FILTER':
            return { ...state, workshopFilter: action.payload, currentPage: 1, secondaryFilter: 'all' };
        case 'SET_SECONDARY_FILTER':
            return { ...state, secondaryFilter: action.payload, currentPage: 1 };
        case 'SET_PAGE':
            return { ...state, currentPage: action.payload };
        case 'SET_EXPORT_MENU':
            return { ...state, isExportMenuOpen: action.payload };
        case 'OPEN_MODAL': {
            const newModals = new Set(state.activeModals);
            newModals.add(action.payload.type);
            return {
                ...state,
                activeModals: newModals,
                modalPayloads: {
                    ...state.modalPayloads,
                    [action.payload.type]: action.payload.data,
                }
            };
        }
        case 'CLOSE_MODAL': {
            const newModals = new Set(state.activeModals);
            newModals.delete(action.payload);
            const newPayloads = { ...state.modalPayloads };
            delete newPayloads[action.payload];
            return {
                ...state,
                activeModals: newModals,
                modalPayloads: newPayloads,
                confirmationState: action.payload === 'confirmation' ? null : state.confirmationState,
            };
        }
        case 'SHOW_CONFIRMATION': {
            const newModals = new Set(state.activeModals);
            newModals.add('confirmation');
            return { ...state, activeModals: newModals, confirmationState: action.payload };
        }
        default:
            return state;
    }
}

const TransfersPage: React.FC<TransfersPageProps> = ({ showToast, onViewUserProfile, onViewInvoice }) => {
    const { users, workshops, updateSubscription, deleteSubscription, restoreSubscription, permanentlyDeleteSubscription, transferSubscription, reactivateSubscription, addSubscription, checkRegistrationAvailability, addUser, convertToInternalCredit, pendingGifts, deletePendingGift, restorePendingGift, permanentlyDeletePendingGift } = useUser();
    const { t } = useAdminTranslation();
    const [state, dispatch] = useReducer(reducer, initialState);
    const exportMenuRef = useRef<HTMLDivElement>(null);
    const [isPendingGiftsModalOpen, setIsPendingGiftsModalOpen] = useState(false);
    const [pendingGiftsTab, setPendingGiftsTab] = useState<'active' | 'trash'>('active');

    // State for column visibility
    const [isColumnMenuOpen, setIsColumnMenuOpen] = useState(false);
    const columnMenuRef = useRef<HTMLDivElement>(null);
    const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
        phone: true,
        workshopLocation: true,
        package: true,
        pricePaid: true,
        remainingAmount: true,
        paymentMethod: true,
        subscriptionDate: true,
    });
    const columnLabels: Record<string, string> = {
        phone: 'رقم الهاتف',
        workshopLocation: 'نوع الورشة',
        package: 'الباقة',
        pricePaid: 'المبلغ المدفوع',
        remainingAmount: 'المبلغ المتبقي',
        paymentMethod: 'طريقة الدفع',
        subscriptionDate: 'تاريخ الاشتراك',
    };
    const handleToggleColumn = (key: string) => {
        setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
                dispatch({ type: 'SET_EXPORT_MENU', payload: false });
            }
            if (columnMenuRef.current && !columnMenuRef.current.contains(event.target as Node)) {
                setIsColumnMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const allSubscriptions = useMemo((): SubscriptionWithDetails[] => {
        return users.flatMap(user =>
            user.subscriptions.map(subscription => {
                const workshop = workshops.find(w => w.id === subscription.workshopId);
                const pkg = workshop?.packages?.find(p => p.id === subscription.packageId);
                if (!workshop) return null;

                const requiredPrice = pkg?.discountPrice ?? pkg?.price ?? workshop.price ?? 0;
                
                const remainingAmount = subscription.paymentMethod === 'GIFT' 
                    ? 0 
                    : requiredPrice - (subscription.pricePaid ?? 0);

                return { user, subscription, workshop, pkg, requiredPrice, remainingAmount };
            }).filter((item): item is SubscriptionWithDetails => !!item)
        ).sort((a, b) => new Date(b.subscription.activationDate || 0).getTime() - new Date(a.subscription.activationDate || 0).getTime());
    }, [users, workshops]);

    const notApprovedSubscriptions = useMemo(() => allSubscriptions.filter(s => s.subscription.isApproved === false && s.subscription.status === SubscriptionStatus.PENDING), [allSubscriptions]);

    const pendingGiftsWithDetails = useMemo(() => {
        const giftsToDisplay = pendingGiftsTab === 'active' 
            ? pendingGifts.filter(gift => !gift.claimedByUserId && !gift.isDeleted)
            : pendingGifts.filter(gift => gift.isDeleted);
            
        return giftsToDisplay
            .map(gift => {
                const workshop = workshops.find(w => w.id === gift.workshopId);
                return { gift, workshop };
            })
            .filter((item): item is { gift: PendingGift, workshop: Workshop } => !!item.workshop)
            .sort((a, b) => new Date(b.gift.createdAt).getTime() - new Date(a.gift.createdAt).getTime());
    }, [pendingGifts, workshops, pendingGiftsTab]);


    const stats = useMemo(() => {
        const activeSubs = allSubscriptions.filter(s => !s.subscription.isDeleted && s.subscription.isApproved !== false);
        const notApproved = notApprovedSubscriptions.length;
        const total = activeSubs.length;
        const transfers = activeSubs.filter(s => s.subscription.status === SubscriptionStatus.TRANSFERRED);
        const refunds = activeSubs.filter(s => s.subscription.status === SubscriptionStatus.REFUNDED);
        const creditPayments = activeSubs.filter(s => s.subscription.paymentMethod === 'CREDIT');
        const totalCredit = users.reduce((sum, user) => sum + (user.internalCredit || 0), 0);
        const pendingGiftsCount = pendingGifts.filter(g => !g.claimedByUserId && !g.isDeleted).length;
        const totalDebts = allSubscriptions.reduce((sum, sub) => sum + (sub.remainingAmount > 0 ? sub.remainingAmount : 0), 0);
        return {
            notApproved, total, transfers, refunds, creditPayments, totalCredit, pendingGiftsCount, totalDebts
        };
    }, [allSubscriptions, notApprovedSubscriptions, users, pendingGifts]);
    
    const filteredSubscriptions = useMemo(() => {
        const source = state.activeTab === 'all'
            ? allSubscriptions.filter(s => !s.subscription.isDeleted && s.subscription.isApproved !== false && s.subscription.status !== SubscriptionStatus.PENDING)
            : allSubscriptions.filter(s => s.subscription.isDeleted);

        let filtered = source;

        if (state.workshopFilter !== 'all') {
            const workshopId = parseInt(state.workshopFilter, 10);
            filtered = filtered.filter(s => s.workshop.id === workshopId);
        }

        if (state.secondaryFilter !== 'all') {
            if (state.secondaryFilter === 'notApproved') {
                filtered = filtered.filter(s => s.subscription.isApproved === false && s.subscription.status === SubscriptionStatus.PENDING);
            } else if (Object.values(SubscriptionStatus).includes(state.secondaryFilter as SubscriptionStatus)) {
                filtered = filtered.filter(s => s.subscription.status === state.secondaryFilter);
            } else if (Object.keys(paymentMethodColors).includes(state.secondaryFilter)) {
                filtered = filtered.filter(s => s.subscription.paymentMethod === state.secondaryFilter);
            }
        }

        if (state.searchTerm) {
            const lowercasedFilter = state.searchTerm.toLowerCase();
            const normalizedPhoneFilter = normalizePhoneNumber(state.searchTerm);
            // FIX: Corrected filter condition to prevent crash when `s` is undefined.
            filtered = filtered.filter(s => 
                s && (
                    s.user.fullName.toLowerCase().includes(lowercasedFilter) ||
                    s.user.email.toLowerCase().includes(lowercasedFilter) ||
                    (normalizedPhoneFilter && normalizePhoneNumber(s.user.phone).includes(normalizedPhoneFilter)) ||
                    s.workshop.title.toLowerCase().includes(lowercasedFilter) ||
                    statusNames[s.subscription.status]?.toLowerCase().includes(lowercasedFilter)
                )
            );
        }

        return filtered;
    }, [allSubscriptions, state.activeTab, state.workshopFilter, state.secondaryFilter, state.searchTerm]);


    const totalPages = Math.ceil(filteredSubscriptions.length / ITEMS_PER_PAGE);
    const paginatedSubscriptions = filteredSubscriptions.slice((state.currentPage - 1) * ITEMS_PER_PAGE, state.currentPage * ITEMS_PER_PAGE);

    // --- Action Handlers ---
    
    const handleExcelExport = () => {
        dispatch({ type: 'SET_EXPORT_MENU', payload: false });
        
        const EXPORT_COLUMNS = [
            { key: 'user', label: 'المشترك' }, { key: 'workshop', label: 'الورشة' },
            { key: 'phone', label: 'رقم الهاتف' }, { key: 'email', label: 'الايميل' },
            { key: 'subscriptionDate', label: 'تاريخ الاشتراك' }, { key: 'package', label: 'الباقة' },
            { key: 'paymentMethod', label: 'طريقة الدفع' }, { key: 'amountPaid', label: 'المبلغ المدفوع' },
            { key: 'remainingAmount', label: 'المبلغ المتبقي' }, { key: 'status', label: 'الحالة' },
        ];

        const dataToExport = filteredSubscriptions.map(item => {
            const row: { [key: string]: string | number } = {};
            EXPORT_COLUMNS.forEach(col => {
                row[col.label] = getCellValue(item, col.key);
            });
            return row;
        });
    
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const cols = EXPORT_COLUMNS.map(c => ({ wch: c.label.length > 20 ? 30 : 20 }));
        worksheet['!cols'] = cols;
        
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Subscriptions');
        XLSX.writeFile(workbook, `Subscriptions_${new Date().toISOString().split('T')[0]}.xlsx`);
    };
    
    const handlePdfExport = () => {
        dispatch({ type: 'SET_EXPORT_MENU', payload: false });
        const EXPORT_COLUMNS = [
            { key: 'user', label: 'المشترك' }, { key: 'workshop', label: 'الورشة' },
            { key: 'phone', label: 'رقم الهاتف' }, { key: 'amountPaid', label: 'المدفوع' },
            { key: 'remainingAmount', label: 'المتبقي' }, { key: 'status', label: 'الحالة' },
        ];
        
        const tableHeaders = EXPORT_COLUMNS.map(c => `<th>${c.label}</th>`).join('');
        const tableRows = filteredSubscriptions.map(item => {
            const cells = EXPORT_COLUMNS.map(c => `<td>${getCellValue(item, c.key)}</td>`).join('');
            return `<tr>${cells}</tr>`;
        }).join('');
    
        const htmlContent = `
            <html>
                <head>
                    <title>تقرير الاشتراكات</title>
                    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;700&display=swap" rel="stylesheet">
                    <style>
                        body { font-family: 'Noto Sans Arabic', sans-serif; direction: rtl; }
                        table { width: 100%; border-collapse: collapse; font-size: 10px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: right; white-space: nowrap; }
                        th { background-color: #f2f2f2; }
                        @page { size: A4 landscape; margin: 15mm; }
                    </style>
                </head>
                <body>
                    <h1>تقرير الاشتراكات</h1>
                    <table>
                        <thead><tr>${tableHeaders}</tr></thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                </body>
            </html>
        `;
        printHtml(htmlContent, 'تقرير الاشتراكات');
    };
    
    const handleApprove = (item: SubscriptionWithDetails) => {
        updateSubscription(item.user.id, item.subscription.id, { isApproved: true });
        showToast(`تمت الموافقة على اشتراك ${item.user.fullName}.`, 'success');
    };

    const handleSoftDelete = (item: SubscriptionWithDetails) => {
        dispatch({ type: 'SHOW_CONFIRMATION', payload: {
            title: 'نقل إلى سلة المهملات',
            message: `هل أنت متأكد من نقل اشتراك "${item.user.fullName}" إلى سلة المهملات؟`,
            onConfirm: () => {
                deleteSubscription(item.user.id, item.subscription.id);
                showToast('تم نقل الاشتراك إلى سلة المهملات.', 'success');
                dispatch({ type: 'CLOSE_MODAL', payload: 'confirmation' });
            },
        }});
    };

    const handleRestore = (item: SubscriptionWithDetails) => {
        restoreSubscription(item.user.id, item.subscription.id);
        showToast('تم استعادة الاشتراك.', 'success');
    };

    const handlePermanentDelete = (item: SubscriptionWithDetails) => {
        dispatch({ type: 'SHOW_CONFIRMATION', payload: {
            title: 'حذف نهائي',
            message: `هل أنت متأكد من حذف اشتراك "${item.user.fullName}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`,
            onConfirm: () => {
                permanentlyDeleteSubscription(item.user.id, item.subscription.id);
                showToast('تم حذف الاشتراك نهائياً.', 'success');
                dispatch({ type: 'CLOSE_MODAL', payload: 'confirmation' });
            },
        }});
    };
    
    const handleTransfer = (userId: number, fromSubId: string, toWorkshopId: number, notes: string) => {
        transferSubscription(userId, fromSubId, toWorkshopId, notes);
        showToast('تم تحويل الاشتراك بنجاح.', 'success');
    };
    
    const handleRefund = (userId: number, subId: string, refundMethod: string) => {
        updateSubscription(userId, subId, { status: SubscriptionStatus.REFUNDED, refundMethod, refundDate: new Date().toISOString() });
        showToast('تم تسجيل المبلغ المسترد بنجاح.', 'success');
    };
    
    const handleConvertToCredit = (item: SubscriptionWithDetails) => {
         dispatch({ type: 'SHOW_CONFIRMATION', payload: {
            title: 'تحويل إلى رصيد داخلي',
            message: `هل أنت متأكد من رغبتك في استرداد مبلغ ${item.subscription.pricePaid?.toFixed(2)} كـ "رصيد داخلي" لحساب ${item.user.fullName}؟`,
            onConfirm: () => {
                convertToInternalCredit(item.user.id, item.subscription.id);
                showToast('تم تحويل المبلغ إلى رصيد داخلي بنجاح.', 'success');
                dispatch({ type: 'CLOSE_MODAL', payload: 'confirmation' });
            },
        }});
    };
    
    const handleDeletePendingGift = (gift: PendingGift) => {
        dispatch({ type: 'SHOW_CONFIRMATION', payload: {
            title: 'نقل إلى سلة المهملات', message: `هل أنت متأكد من نقل هذه الهدية إلى سلة المهملات؟`,
            onConfirm: () => {
                deletePendingGift(gift.id);
                dispatch({ type: 'CLOSE_MODAL', payload: 'confirmation' });
            },
        }});
    };
    
    const handlePermanentDeleteGift = (gift: PendingGift) => {
        dispatch({ type: 'SHOW_CONFIRMATION', payload: {
            title: 'حذف نهائي', message: `هل أنت متأكد من حذف هذه الهدية نهائياً؟`,
            onConfirm: () => {
                permanentlyDeletePendingGift(gift.id);
                dispatch({ type: 'CLOSE_MODAL', payload: 'confirmation' });
            },
        }});
    };

    const handleCopyGiftLink = (giftId: string) => {
        const link = `${window.location.origin}${window.location.pathname}#claim-gift/${giftId}`;
        navigator.clipboard.writeText(link).then(() => {
            showToast('تم نسخ رابط الهدية بنجاح!', 'success');
        });
    };

    const getCellValue = (item: SubscriptionWithDetails, key: string): string | number => {
        const { user, subscription, workshop, pkg, remainingAmount } = item;
        switch (key) {
            case 'subscriptionDate': return formatArabicDate(subscription.activationDate);
            case 'workshop': return workshop.title;
            case 'user': return user.fullName;
            case 'email': return user.email;
            case 'phone': return user.phone;
            case 'package': return pkg?.name || (workshop.isRecorded ? '-' : 'أساسي');
            case 'paymentMethod': return subscription.paymentMethod || '-';
            case 'amountPaid': return subscription.pricePaid?.toFixed(2) || '0.00';
            case 'remainingAmount': return remainingAmount.toFixed(2);
            case 'status': return statusNames[subscription.status];
            default: return '';
        }
    };

    // --- RENDER FUNCTIONS ---

    const renderSecondaryFilters = () => {
        const workshop = workshops.find(w => w.id.toString() === state.workshopFilter);
        const options: { value: string; label: string }[] = [];
        
        if (workshop) {
            workshop.packages?.forEach(p => options.push({ value: p.id.toString(), label: p.name }));
        } else {
            options.push(
                { value: SubscriptionStatus.ACTIVE, label: 'نشط' },
                { value: SubscriptionStatus.REFUNDED, label: 'مسترد' },
                { value: SubscriptionStatus.TRANSFERRED, label: 'محول' },
                { value: SubscriptionStatus.PENDING, label: 'قيد الانتظار' },
                { value: 'notApproved', label: 'موافقات معلقة' },
                { value: 'BANK', label: 'دفع بنكي' },
                { value: 'LINK', label: 'رابط دفع' },
                { value: 'GIFT', label: 'هدية' },
                { value: 'CREDIT', label: 'رصيد' }
            );
        }
        
        return (
            <select value={state.secondaryFilter} onChange={e => dispatch({ type: 'SET_SECONDARY_FILTER', payload: e.target.value })} className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm">
                <option value="all">الكل</option>
                {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
        );
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            dispatch({ type: 'SET_PAGE', payload: newPage });
        }
    };
    
    const openModal = (type: ModalType, data?: any) => dispatch({ type: 'OPEN_MODAL', payload: { type, data } });
    const closeModal = (type: ModalType) => dispatch({ type: 'CLOSE_MODAL', payload: type });

    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-white">{t('subscriptions.title')}</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title={t('subscriptions.pendingApprovals')} value={stats.notApproved} icon={CheckCircleIcon} colorClass="text-yellow-400" onClick={() => openModal('notApproved')} badge={stats.notApproved > 0} />
                <StatCard title={t('subscriptions.totalSubscriptions')} value={stats.total} icon={CollectionIcon} colorClass="text-sky-400" onClick={() => openModal('statsDetailed')} />
                <StatCard title={t('subscriptions.totalTransfers')} value={stats.transfers.length} icon={SwitchIcon} colorClass="text-indigo-400" onClick={() => openModal('statsTransfers', stats.transfers)} />
                <StatCard title={t('subscriptions.totalRefunds')} value={stats.refunds.length} icon={RefundIcon} colorClass="text-rose-400" onClick={() => openModal('statsRefunds', stats.refunds)} />
                <StatCard title="الاشتراكات بالرصيد" value={stats.creditPayments.length} icon={CreditCardIcon} colorClass="text-amber-400" onClick={() => openModal('creditPayments', stats.creditPayments)} />
                <StatCard title="إجمالي الأرصدة المتاحة" value={stats.totalCredit.toFixed(2)} icon={BanknotesIcon} colorClass="text-emerald-400" onClick={() => openModal('creditBalances')} />
                <StatCard title="إجمالي المديونيات" value={stats.totalDebts.toFixed(2)} icon={ExclamationCircleIcon} colorClass="text-red-400" onClick={() => openModal('debt', allSubscriptions.filter(s => s.remainingAmount > 0))} />
                <StatCard title="الهدايا المعلقة" value={stats.pendingGiftsCount} icon={GiftIcon} colorClass="text-purple-400" onClick={() => setIsPendingGiftsModalOpen(true)} badge={stats.pendingGiftsCount > 0} />
            </div>

            <div className="bg-black/20 p-4 rounded-lg border border-slate-700/50">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                     <div className="flex-grow w-full">
                        <input type="text" placeholder={t('subscriptions.searchPlaceholder')} value={state.searchTerm} onChange={e => dispatch({ type: 'SET_SEARCH', payload: e.target.value })} className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm" />
                    </div>
                     <div className="flex-grow w-full">
                        <select value={state.workshopFilter} onChange={e => dispatch({ type: 'SET_WORKSHOP_FILTER', payload: e.target.value })} className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm">
                            <option value="all">{t('subscriptions.allWorkshops')}</option>
                            {workshops.filter(w => !w.isDeleted).map(w => <option key={w.id} value={w.id}>{w.title}</option>)}
                        </select>
                    </div>
                     <div className="flex-grow w-full">
                        {renderSecondaryFilters()}
                    </div>
                </div>
            </div>
            
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-x-2 bg-slate-800/60 p-1 rounded-lg w-fit">
                    <button onClick={() => dispatch({ type: 'SET_TAB', payload: 'all' })} className={`px-3 py-1.5 text-xs font-bold rounded-md ${state.activeTab === 'all' ? 'bg-fuchsia-500/50 text-white' : 'hover:bg-slate-700/50'}`}>{t('subscriptions.all')}</button>
                    <button onClick={() => dispatch({ type: 'SET_TAB', payload: 'trash' })} className={`px-3 py-1.5 text-xs font-bold rounded-md ${state.activeTab === 'trash' ? 'bg-fuchsia-500/50 text-white' : 'hover:bg-slate-700/50'}`}>{t('subscriptions.trash')}</button>
                </div>
                 <div className="flex items-center gap-x-2">
                    <div className="relative" ref={columnMenuRef}>
                        <button onClick={() => setIsColumnMenuOpen(p => !p)} className="flex items-center gap-x-2 bg-slate-700/70 hover:bg-slate-600/70 text-white font-bold py-2 px-3 rounded-lg text-sm" title="إظهار/إخفاء الحقول">
                            <CogIcon className="w-5 h-5"/>
                        </button>
                        {isColumnMenuOpen && (
                            <div className="absolute left-0 mt-2 w-56 bg-slate-800 border border-slate-600 rounded-md shadow-lg z-20 p-2 space-y-1">
                                {Object.keys(visibleColumns).map((key) => (
                                    <label key={key} className="flex items-center gap-x-2 p-2 rounded-md hover:bg-fuchsia-500/10 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={visibleColumns[key as keyof typeof visibleColumns]}
                                            onChange={() => handleToggleColumn(key)}
                                            className="h-4 w-4 rounded bg-slate-700 border-slate-500 text-fuchsia-500 focus:ring-fuchsia-500"
                                        />
                                        <span className="text-sm font-semibold">{columnLabels[key as keyof typeof columnLabels]}</span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="relative" ref={exportMenuRef}>
                        <button onClick={() => dispatch({ type: 'SET_EXPORT_MENU', payload: !state.isExportMenuOpen })} className="flex items-center gap-x-2 bg-slate-700/70 hover:bg-slate-600/70 text-white font-bold py-2 px-3 rounded-lg text-sm" title="تصدير">
                            <DownloadIcon className="w-5 h-5"/>
                        </button>
                        {state.isExportMenuOpen && (
                            <div className="absolute left-0 mt-2 w-48 bg-slate-800 border border-slate-600 rounded-md shadow-lg z-20">
                                <button onClick={handleExcelExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-fuchsia-500/20 flex items-center gap-x-2"><DownloadIcon className="w-4 h-4"/><span>Excel</span></button>
                                <button onClick={handlePdfExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-fuchsia-500/20 flex items-center gap-x-2"><PrintIcon className="w-4 h-4"/><span>PDF</span></button>
                            </div>
                        )}
                    </div>
                    <button onClick={() => openModal('add')} className="flex items-center gap-x-2 bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold py-2 px-3 rounded-lg text-sm">
                        <PlusCircleIcon className="w-5 h-5"/>
                        <span className="hidden sm:inline">{t('subscriptions.newSubscription')}</span>
                    </button>
                 </div>
            </div>
            
             <div className="text-right text-xs text-slate-400 mb-2">
                عرض {paginatedSubscriptions.length} من أصل {filteredSubscriptions.length} اشتراك
            </div>

            <div className="bg-black/20 rounded-b-lg border border-t-0 border-slate-700/50">
                {/* Mobile View */}
                <div className="md:hidden space-y-3 p-2">
                    {paginatedSubscriptions.map(item => {
                        const { user, subscription, workshop, pkg, remainingAmount } = item;
                        return (
                            <div key={subscription.id} className="bg-slate-800/50 p-3 rounded-lg border border-slate-700 space-y-3">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-bold text-base text-white">{user.fullName}</p>
                                            <p className="font-bold text-sm text-fuchsia-300">{workshop.title}</p>
                                        </div>
                                        {visibleColumns.pricePaid && (
                                            <p className="font-bold text-base text-yellow-300 flex-shrink-0">{subscription.pricePaid?.toFixed(2)} درهم</p>
                                        )}
                                    </div>
                                     <div className="flex items-center gap-x-2 text-sm">
                                        <EnvelopeIcon className="w-4 h-4 text-slate-400"/>
                                        <p className="text-slate-300">{user.email}</p>
                                        <button type="button" onClick={() => { navigator.clipboard.writeText(user.email); showToast('تم نسخ البريد الإلكتروني!', 'success'); }} className="p-1 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="نسخ البريد الإلكتروني">
                                            <ClipboardCopyIcon className="w-4 h-4"/>
                                        </button>
                                    </div>
                                    {visibleColumns.phone && (
                                        <div className="flex items-center gap-x-2">
                                            <a href={`https://wa.me/${normalizePhoneNumber(user.phone)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-x-2 group">
                                                <WhatsAppIcon className="w-5 h-5 text-sky-400"/>
                                                <span className="font-mono font-bold text-lg text-sky-400 group-hover:underline">
                                                    {user.phone.replace(/^\+/, '')}
                                                </span>
                                            </a>
                                            <button type="button" onClick={() => { navigator.clipboard.writeText(user.phone); showToast('تم نسخ رقم الهاتف!', 'success'); }} className="p-1 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="نسخ رقم الهاتف">
                                                <ClipboardCopyIcon className="w-4 h-4"/>
                                            </button>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="border-t border-slate-700/50 pt-2 flex justify-between items-center">
                                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs font-bold">
                                        <span className={`px-2 py-1 rounded-full ${statusColors[subscription.status]}`}>{statusNames[subscription.status]}</span>
                                        {visibleColumns.paymentMethod && <span className={`px-2 py-1 rounded-full ${paymentMethodColors[subscription.paymentMethod || '']}`}>{subscription.paymentMethod}</span>}
                                        {visibleColumns.package && <span className="text-slate-300">{pkg?.name || '-'}</span>}
                                    </div>
                                    <div className="flex items-center justify-end gap-x-1">
                                         {state.activeTab === 'all' ? (
                                            <>
                                                <button onClick={() => onViewUserProfile(user)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-sky-500/20 hover:text-sky-400" title="عرض الملف الشخصي"><UserCircleIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('transfer', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-violet-500/20 hover:text-violet-400" title="تحويل"><SwitchIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('refund', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-rose-500/20 hover:text-rose-400" title="استرداد"><RefundIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('edit', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-amber-500/20 hover:text-amber-400" title="تعديل"><PencilIcon className="w-6 h-6"/></button>
                                                <button onClick={() => handleSoftDelete(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-red-500/20 hover:text-red-400" title="نقل إلى سلة المهملات"><TrashIcon className="w-6 h-6"/></button>
                                            </>
                                        ) : (
                                            <>
                                                <button onClick={() => handleRestore(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-green-500/20 hover:text-green-400" title="استعادة"><RestoreIcon className="w-6 h-6"/></button>
                                                <button onClick={() => handlePermanentDelete(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-red-500/20 hover:text-red-400" title="حذف نهائي"><TrashIcon className="w-6 h-6"/></button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                {/* Desktop View */}
                <div className="hidden md:block space-y-2 p-2">
                    {paginatedSubscriptions.map(item => {
                        const { user, subscription, workshop, pkg, remainingAmount } = item;
                        return (
                            <div key={subscription.id} className="bg-slate-800/50 rounded-lg border border-slate-700 hover:border-yellow-500/50 transition-colors text-base font-bold">
                                {/* Top Row */}
                                <div className="grid grid-cols-12 gap-4 px-4 py-3 items-center">
                                    <div className="col-span-3">
                                        <div className="flex items-center gap-x-2">
                                            <UserIcon className="w-4 h-4 text-slate-400"/>
                                            <p className="font-bold text-base text-white">{user.fullName}</p>
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <div className="flex items-center gap-x-2">
                                            <AcademicCapIcon className="w-4 h-4 text-slate-400"/>
                                            <p className="font-bold text-sm text-fuchsia-300">{workshop.title}</p>
                                        </div>
                                    </div>
                                    <div className="col-span-3">
                                        <div className="flex items-center gap-x-2">
                                            <EnvelopeIcon className="w-4 h-4 text-slate-400"/>
                                            <p className="font-semibold text-sm text-slate-300">{user.email}</p>
                                            <button type="button" onClick={() => { navigator.clipboard.writeText(user.email); showToast('تم نسخ البريد الإلكتروني!', 'success'); }} className="p-1 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="نسخ البريد الإلكتروني">
                                                <ClipboardCopyIcon className="w-4 h-4"/>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="col-span-3">
                                        <div className="flex items-center gap-x-2">
                                            <a href={`https://wa.me/${normalizePhoneNumber(user.phone)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-x-2 group">
                                                <WhatsAppIcon className="w-5 h-5 text-sky-400"/>
                                                <span className="font-mono font-bold text-xl text-sky-400 group-hover:underline">
                                                    {user.phone.replace(/^\+/, '')}
                                                </span>
                                            </a>
                                            <button type="button" onClick={() => { navigator.clipboard.writeText(user.phone); showToast('تم نسخ رقم الهاتف!', 'success'); }} className="p-1 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white" title="نسخ رقم الهاتف">
                                                <ClipboardCopyIcon className="w-4 h-4"/>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="col-span-1 text-center">
                                        <p className="font-bold text-base">{subscription.pricePaid?.toFixed(2) || '0.00'}</p>
                                    </div>
                                </div>
                                {/* Bottom Row */}
                                <div className="bg-black/20 px-4 py-2 border-t border-slate-700/50 flex justify-between items-center">
                                    <div className="flex flex-wrap gap-x-6 gap-y-1 items-center">
                                        <div className="flex items-center gap-x-2">
                                            <span className={`px-2 py-1 text-xs font-bold rounded-full ${statusColors[subscription.status]}`}>{statusNames[subscription.status]}</span>
                                        </div>
                                        {visibleColumns.package && <div className="flex items-center gap-x-2"><TagIcon className="w-4 h-4 text-slate-500"/><span>{pkg?.name || '-'}</span></div>}
                                        {visibleColumns.paymentMethod && <div className="flex items-center gap-x-1">
                                            <CreditCardIcon className="w-4 h-4 text-slate-500"/>
                                            <span className={`px-2 py-0.5 text-xs rounded-full ${paymentMethodColors[subscription.paymentMethod || '']}`}>{subscription.paymentMethod || '-'}</span>
                                        </div>}
                                        {visibleColumns.remainingAmount && remainingAmount > 0 && <div className="flex items-center gap-x-2 text-red-400"><ExclamationCircleIcon className="w-4 h-4"/><span>متبقي: {remainingAmount.toFixed(2)}</span></div>}
                                        {visibleColumns.subscriptionDate && <div className="flex items-center gap-x-2"><CalendarIcon className="w-4 h-4 text-slate-500"/><span>{formatArabicDate(subscription.activationDate)}</span></div>}
                                    </div>
                                    <div className="flex items-center justify-end gap-x-1">
                                         {state.activeTab === 'all' ? (
                                            <>
                                                <button onClick={() => onViewUserProfile(user)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-sky-500/20 hover:text-sky-400" title="عرض الملف الشخصي"><UserCircleIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('transfer', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-violet-500/20 hover:text-violet-400" title="تحويل"><SwitchIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('refund', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-rose-500/20 hover:text-rose-400" title="استرداد"><RefundIcon className="w-6 h-6"/></button>
                                                <button onClick={() => handleConvertToCredit(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-emerald-500/20 hover:text-emerald-400" title="تحويل إلى رصيد داخلي"><BanknotesIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('edit', { user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-amber-500/20 hover:text-amber-400" title="تعديل"><PencilIcon className="w-6 h-6"/></button>
                                                <button onClick={() => openModal('subscriptionRecordingAccess', { user, subscription, workshop })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-cyan-500/20 hover:text-cyan-400" title="صلاحية التسجيلات"><CalendarIcon className="w-6 h-6"/></button>
                                                <button onClick={() => onViewInvoice({ user, subscription })} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-teal-500/20 hover:text-teal-400" title="عرض الفاتورة"><ReceiptTaxIcon className="w-6 h-6"/></button>
                                                <button onClick={() => handleSoftDelete(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-red-500/20 hover:text-red-400" title="نقل إلى سلة المهملات"><TrashIcon className="w-6 h-6"/></button>
                                            </>
                                        ) : (
                                            <>
                                                <button onClick={() => handleRestore(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-green-500/20 hover:text-green-400" title="استعادة"><RestoreIcon className="w-6 h-6"/></button>
                                                <button onClick={() => handlePermanentDelete(item)} className="p-2.5 rounded-full text-slate-400 transition-colors duration-200 hover:bg-red-500/20 hover:text-red-400" title="حذف نهائي"><TrashIcon className="w-6 h-6"/></button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-4">
                    <button onClick={() => handlePageChange(state.currentPage - 1)} disabled={state.currentPage === 1} className="py-2 px-4 rounded-md bg-slate-700/50 text-white font-bold text-sm disabled:opacity-50">السابق</button>
                    <span className="text-white font-bold text-sm">صفحة {state.currentPage} من {totalPages}</span>
                    <button onClick={() => handlePageChange(state.currentPage + 1)} disabled={state.currentPage === totalPages} className="py-2 px-4 rounded-md bg-slate-700/50 text-white font-bold text-sm disabled:opacity-50">التالي</button>
                </div>
            )}

            {/* Modals */}
            {state.activeModals.has('transfer') && <TransferWorkshopModal isOpen={true} onClose={() => closeModal('transfer')} user={state.modalPayloads.transfer.user} subscription={state.modalPayloads.transfer.subscription} onConfirm={handleTransfer} />}
            {state.activeModals.has('refund') && <RefundModal isOpen={true} onClose={() => closeModal('refund')} user={state.modalPayloads.refund.user} subscription={state.modalPayloads.refund.subscription} onConfirm={handleRefund} />}
            {state.activeModals.has('edit') && <EditSubscriptionModal isOpen={true} onClose={() => closeModal('edit')} user={state.modalPayloads.edit.user} subscription={state.modalPayloads.edit.subscription} onSuccess={(msg) => showToast(msg, 'success')} />}
            {state.activeModals.has('add') && <AddSubscriptionModal isOpen={true} onClose={() => closeModal('add')} onSuccess={(msg) => showToast(msg, 'success')} showToast={showToast} />}
            {state.activeModals.has('notApproved') && <NotApprovedModal isOpen={true} onClose={() => closeModal('notApproved')} subscriptions={notApprovedSubscriptions} onApprove={handleApprove} onImportClick={() => openModal('excelImport')} />}
            {state.activeModals.has('statsTransfers') && <TransfersStatsModal isOpen={true} onClose={() => closeModal('statsTransfers')} subscriptions={state.modalPayloads.statsTransfers} />}
            {state.activeModals.has('statsRefunds') && <RefundsStatsModal isOpen={true} onClose={() => closeModal('statsRefunds')} subscriptions={state.modalPayloads.statsRefunds} />}
            {state.activeModals.has('statsDetailed') && <DetailedStatsModal isOpen={true} onClose={() => closeModal('statsDetailed')} />}
            {state.activeModals.has('recordingAccess') && <RecordingAccessModal isOpen={true} onClose={() => closeModal('recordingAccess')} user={state.modalPayloads.recordingAccess.user} subscription={state.modalPayloads.recordingAccess.subscription} showToast={showToast} />}
            {state.activeModals.has('creditPayments') && <CreditPaymentsModal isOpen={true} onClose={() => closeModal('creditPayments')} subscriptions={state.modalPayloads.creditPayments} />}
            {state.activeModals.has('creditBalances') && <CreditBalancesModal isOpen={true} onClose={() => closeModal('creditBalances')} />}
            {state.activeModals.has('excelImport') && <ExcelImportModal isOpen={true} onClose={() => closeModal('excelImport')} onSuccess={() => { closeModal('excelImport'); showToast('تم استيراد الاشتراكات بنجاح.', 'success'); }} />}
            {state.activeModals.has('subscriptionRecordingAccess') && <SubscriptionRecordingAccessModal isOpen={true} onClose={() => closeModal('subscriptionRecordingAccess')} {...state.modalPayloads.subscriptionRecordingAccess} showToast={showToast} />}
            {state.activeModals.has('debt') && <DebtModal isOpen={true} onClose={() => closeModal('debt')} subscriptions={state.modalPayloads.debt} />}
            {state.activeModals.has('confirmation') && state.confirmationState && <ConfirmationModal isOpen={true} onClose={() => closeModal('confirmation')} {...state.confirmationState} />}

            {isPendingGiftsModalOpen && (
                 <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-70 p-4">
                    <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-4xl border border-purple-500/80 max-h-[90vh] flex flex-col">
                        <header className="p-4 flex justify-between items-center border-b border-purple-500/50">
                            <h2 className="text-xl font-bold text-purple-300">الهدايا المعلقة</h2>
                            <button onClick={() => setIsPendingGiftsModalOpen(false)} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                        </header>
                         <div className="border-b border-slate-700/50 p-2"><nav className="flex space-x-2">
                             <button onClick={() => setPendingGiftsTab('active')} className={`px-3 py-1.5 text-xs font-bold rounded-md ${pendingGiftsTab === 'active' ? 'bg-purple-500/50' : 'hover:bg-slate-700/50'}`}>نشط</button>
                             <button onClick={() => setPendingGiftsTab('trash')} className={`px-3 py-1.5 text-xs font-bold rounded-md ${pendingGiftsTab === 'trash' ? 'bg-purple-500/50' : 'hover:bg-slate-700/50'}`}>سلة المهملات</button>
                         </nav></div>
                        <div className="p-6 overflow-y-auto">
                            <table className="min-w-full text-sm">
                                <thead className="text-purple-300 uppercase font-bold text-xs">
                                    <tr className="border-b-2 border-purple-500/30">
                                        <th className="p-2 text-right">المرسل</th><th className="p-2 text-right">الورشة</th><th className="p-2 text-right">المستلم</th><th className="p-2 text-center">تاريخ الإنشاء</th><th className="p-2 text-center">الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingGiftsWithDetails.map(({ gift, workshop }) => (
                                        <tr key={gift.id} className="border-b border-slate-800 hover:bg-purple-500/10">
                                            <td className="p-2 text-right">{gift.gifterName}</td>
                                            <td className="p-2 text-right">{workshop.title}</td>
                                            <td className="p-2 text-right">
                                                {gift.recipientName} (
                                                <a href={`https://wa.me/${normalizePhoneNumber(gift.recipientWhatsapp)}`} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline font-mono">
                                                    {gift.recipientWhatsapp.replace(/^\+/, '')}
                                                </a>
                                                )
                                            </td>
                                            <td className="p-2 text-center">{formatArabicDate(gift.createdAt)}</td>
                                            <td className="p-2 text-center">
                                                {pendingGiftsTab === 'active' ? (<div className="flex items-center justify-center gap-x-2">
                                                    <button onClick={() => handleCopyGiftLink(gift.id)} className="p-2 rounded-full text-slate-300 hover:bg-sky-500/20" title="نسخ رابط الهدية"><ClipboardCopyIcon className="w-5 h-5"/></button>
                                                    <button onClick={() => handleDeletePendingGift(gift)} className="p-2 rounded-full text-slate-300 hover:bg-red-500/20" title="حذف"><TrashIcon className="w-5 h-5"/></button>
                                                </div>) : (<div className="flex items-center justify-center gap-x-2">
                                                    <button onClick={() => restorePendingGift(gift.id)} className="p-2 rounded-full text-slate-300 hover:bg-green-500/20" title="استعادة"><RestoreIcon className="w-5 h-5"/></button>
                                                    <button onClick={() => handlePermanentDeleteGift(gift)} className="p-2 rounded-full text-slate-300 hover:bg-red-500/20" title="حذف نهائي"><TrashIcon className="w-5 h-5"/></button>
                                                </div>)}
                                            </td>
                                        </tr>
                                    ))}
                                    {pendingGiftsWithDetails.length === 0 && (
                                        <tr><td colSpan={5} className="p-12 text-center text-slate-400">لا توجد هدايا في هذا القسم.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                 </div>
            )}
        </div>
    );
};

export default TransfersPage;
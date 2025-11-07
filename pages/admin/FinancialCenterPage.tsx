import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useUser } from '../../context/UserContext';
import { SubscriptionStatus, Workshop, Payment, Expense, OrderStatus, Product, User } from '../../types';
import { 
    DownloadIcon, ChevronDownIcon, ChartBarIcon, CloseIcon, TrashIcon, PrintIcon, 
    ArrowCircleDownIcon, ArrowCircleUpIcon, ReceiptTaxIcon, ArchiveBoxIcon
} from '../../components/icons';
import { formatArabicDate, printHtml } from '../../utils';
import PaymentsModal from '../../components/PaymentsModal';
// FIX: Changed to a named import to match the updated export in ExpensesModal.tsx.
import { ExpensesModal } from '../../components/ExpensesModal';
import PaidTaxReportModal from '../../components/PaidTaxReportModal';
import CollectedTaxReportModal from '../../components/CollectedTaxReportModal';
import AnnualTaxReportModal from './AnnualTaxReportModal';
import { useAdminTranslation } from './AdminTranslationContext';

declare const XLSX: any;

// ====================================================================================
// 1. TRAINER FINANCIAL REPORT TAB (WORKSHOPS ONLY)
// ====================================================================================

interface TrainerFinancialReportTabProps {
  showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

const TrainerFinancialReportTab: React.FC<TrainerFinancialReportTabProps> = ({ showToast }) => {
    const { users, workshops, expenses, products, consultationRequests, updateWorkshop } = useUser();
    const [editingPaymentsFor, setEditingPaymentsFor] = useState<Workshop | null>(null);
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
    const exportMenuRef = useRef<HTMLDivElement>(null);
    const [workshopFilter, setWorkshopFilter] = useState('all');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
                setIsExportMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const profitData = useMemo(() => {
        return workshops.filter(w => !w.isDeleted).map(workshop => {
          const subscriptions = users.flatMap(u => u.subscriptions.filter(s => s.workshopId === workshop.id && (s.status === SubscriptionStatus.ACTIVE || s.status === SubscriptionStatus.TRANSFERRED) && s.isApproved !== false));
          const totalRevenue = subscriptions.reduce((sum, s) => sum + (s.pricePaid || 0), 0);
          const revenueExcludingTax = totalRevenue / 1.05;
          const workshopExpenses = expenses.filter(e => e.workshopId === workshop.id && !e.isDeleted).reduce((sum, e) => sum + (e.includesVat !== false ? e.amount / 1.05 : e.amount), 0);
          const netProfit = revenueExcludingTax - workshopExpenses;
          const trainerPercentage = workshop.trainerPercentage || 0;
          const trainerShare = netProfit * (trainerPercentage / 100);
          const companyShare = netProfit - trainerShare;
          const totalPaidToTrainer = (workshop.trainerPayments || []).reduce((sum, p) => sum + p.amount, 0);
          const remainingForTrainer = trainerShare - totalPaidToTrainer;

          return { workshop, totalRevenue, revenueExcludingTax, workshopExpenses, netProfit, trainerShare, companyShare, totalPaidToTrainer, remainingForTrainer };
        });
    }, [users, workshops, expenses]);
    
    const filteredWorkshopData = useMemo(() => {
        if (workshopFilter === 'all') {
            return profitData;
        }
        return profitData.filter(d => d.workshop.id === parseInt(workshopFilter, 10));
    }, [profitData, workshopFilter]);


    const handleSavePayments = (workshopId: number, data: { payments: Payment[]; percentage: number }) => {
        const updatedWorkshop = workshops.find(w => w.id === workshopId);
        if (updatedWorkshop) {
            updateWorkshop({ ...updatedWorkshop, trainerPayments: data.payments, trainerPercentage: data.percentage });
            showToast('تم حفظ سجل الدفعات بنجاح.', 'success');
        }
    };
    
    const handleExcelExport = () => {
        setIsExportMenuOpen(false);
        const filterName = workshopFilter === 'all'
            ? 'All_Workshops'
            : workshops.find(w => w.id === parseInt(workshopFilter, 10))?.title.replace(/\s/g, '_') || 'Filtered';
        const filename = `Workshop_Financials_${filterName}_${new Date().toISOString().split('T')[0]}.xlsx`;

        const dataToExport = filteredWorkshopData.map(d => ({
            'الورشة': d.workshop.title,
            'إجمالي الإيرادات': d.totalRevenue.toFixed(2),
            'الإيرادات (بعد الضريبة)': d.revenueExcludingTax.toFixed(2),
            'المصروفات': d.workshopExpenses.toFixed(2),
            'صافي الربح': d.netProfit.toFixed(2),
            'حصة المدربة': d.trainerShare.toFixed(2),
            'حصة الشركة': d.companyShare.toFixed(2),
            'إجمالي المدفوع للمدربة': d.totalPaidToTrainer.toFixed(2),
            'المتبقي للمدربة': d.remainingForTrainer.toFixed(2),
        }));
        
        const totals = filteredWorkshopData.reduce((acc, d) => {
            acc.totalRevenue += d.totalRevenue;
            acc.revenueExcludingTax += d.revenueExcludingTax;
            acc.workshopExpenses += d.workshopExpenses;
            acc.netProfit += d.netProfit;
            acc.trainerShare += d.trainerShare;
            acc.companyShare += d.companyShare;
            acc.totalPaidToTrainer += d.totalPaidToTrainer;
            acc.remainingForTrainer += d.remainingForTrainer;
            return acc;
        }, { totalRevenue: 0, revenueExcludingTax: 0, workshopExpenses: 0, netProfit: 0, trainerShare: 0, companyShare: 0, totalPaidToTrainer: 0, remainingForTrainer: 0 });

        const totalsRow = {
            'الورشة': 'الإجمالي',
            'إجمالي الإيرادات': totals.totalRevenue.toFixed(2),
            'الإيرادات (بعد الضريبة)': totals.revenueExcludingTax.toFixed(2),
            'المصروفات': totals.workshopExpenses.toFixed(2),
            'صافي الربح': totals.netProfit.toFixed(2),
            'حصة المدربة': totals.trainerShare.toFixed(2),
            'حصة الشركة': totals.companyShare.toFixed(2),
            'إجمالي المدفوع للمدربة': totals.totalPaidToTrainer.toFixed(2),
            'المتبقي للمدربة': totals.remainingForTrainer.toFixed(2),
        };

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        XLSX.utils.sheet_add_json(worksheet, [totalsRow], { skipHeader: true, origin: -1 });

        worksheet['!cols'] = Array(9).fill({ wch: 20 });
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Financial Report');
        XLSX.writeFile(workbook, filename);
    };

    const handlePdfExport = () => {
        setIsExportMenuOpen(false);
        const filterName = workshopFilter === 'all'
            ? 'كل الورشات'
            : workshops.find(w => w.id === parseInt(workshopFilter, 10))?.title || 'ورشة محددة';

        const tableRows = filteredWorkshopData.map(d => `
            <tr>
                <td>${d.workshop.title}</td>
                <td>${d.netProfit.toFixed(2)}</td>
                <td>${d.trainerShare.toFixed(2)}</td>
                <td>${d.companyShare.toFixed(2)}</td>
                <td>${d.totalPaidToTrainer.toFixed(2)}</td>
                <td>${d.remainingForTrainer.toFixed(2)}</td>
            </tr>
        `).join('');

        const totals = filteredWorkshopData.reduce((acc, d) => ({
            netProfit: acc.netProfit + d.netProfit,
            trainerShare: acc.trainerShare + d.trainerShare,
            companyShare: acc.companyShare + d.companyShare,
            totalPaidToTrainer: acc.totalPaidToTrainer + d.totalPaidToTrainer,
            remainingForTrainer: acc.remainingForTrainer + d.remainingForTrainer
        }), { netProfit: 0, trainerShare: 0, companyShare: 0, totalPaidToTrainer: 0, remainingForTrainer: 0 });
        
        const totalRow = `
            <tfoot>
                <tr>
                    <td>الإجمالي</td>
                    <td>${totals.netProfit.toFixed(2)}</td>
                    <td>${totals.trainerShare.toFixed(2)}</td>
                    <td>${totals.companyShare.toFixed(2)}</td>
                    <td>${totals.totalPaidToTrainer.toFixed(2)}</td>
                    <td>${totals.remainingForTrainer.toFixed(2)}</td>
                </tr>
            </tfoot>
        `;
        
        const html = `
            <html>
                <head>
                    <title>التقرير المالي - ${filterName}</title>
                    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;700&display=swap" rel="stylesheet">
                    <style>
                        body { font-family: 'Noto Sans Arabic', sans-serif; direction: rtl; }
                        table { width: 100%; border-collapse: collapse; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                        th { background-color: #f2f2f2; }
                        tfoot { font-weight: bold; background-color: #f2f2f2; }
                        @page { size: A4 landscape; margin: 20mm; }
                        h1, h2 { text-align: right; }
                    </style>
                </head>
                <body>
                    <h1>التقرير المالي للورش</h1>
                    <h2>التصنيف: ${filterName}</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>الورشة</th>
                                <th>صافي الربح</th>
                                <th>حصة المدربة</th>
                                <th>حصة الشركة</th>
                                <th>إجمالي المدفوع للمدربة</th>
                                <th>المتبقي للمدربة</th>
                            </tr>
                        </thead>
                        <tbody>${tableRows}</tbody>
                        ${totalRow}
                    </table>
                </body>
            </html>
        `;
        printHtml(html, `التقرير المالي - ${filterName}`);
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center text-xs text-slate-400 mb-2">
                <span>عرض بيانات {filteredWorkshopData.length} ورشة</span>
                <div className="flex items-center gap-x-4">
                    <div className="flex items-center gap-x-2">
                        <label htmlFor="financial-workshop-filter" className="text-sm font-bold text-slate-300">فلتر الورشة:</label>
                        <select
                            id="financial-workshop-filter"
                            value={workshopFilter}
                            onChange={(e) => setWorkshopFilter(e.target.value)}
                            className="p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm w-60"
                        >
                            <option value="all">كل الورشات</option>
                            {workshops.filter(w => !w.isDeleted).map(w => (
                                <option key={w.id} value={w.id}>{w.title}</option>
                            ))}
                        </select>
                    </div>
                    <div className="relative" ref={exportMenuRef}>
                        <button onClick={() => setIsExportMenuOpen(p => !p)} className="flex items-center gap-x-2 bg-slate-700/70 hover:bg-slate-600/70 text-white font-bold py-2 px-3 rounded-lg text-sm">
                            <DownloadIcon className="w-5 h-5"/><span>تصدير</span><ChevronDownIcon className="w-4 h-4" />
                        </button>
                        {isExportMenuOpen && (
                            <div className="absolute left-0 mt-2 w-48 bg-slate-800 border border-slate-600 rounded-md shadow-lg z-10">
                                <button onClick={handleExcelExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-fuchsia-500/20 flex items-center gap-x-2"><DownloadIcon className="w-4 h-4"/><span>Excel</span></button>
                                <button onClick={handlePdfExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-fuchsia-500/20 flex items-center gap-x-2"><PrintIcon className="w-4 h-4"/><span>PDF</span></button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="bg-black/20 rounded-lg border border-slate-700/50">
                {/* Mobile Card View */}
                <div className="md:hidden space-y-3 p-3">
                    {filteredWorkshopData.map(data => (
                        <div key={data.workshop.id} className="bg-slate-800/50 p-3 rounded-lg border border-slate-700 space-y-3 hover:border-yellow-500/50 transition-colors">
                            <h4 className="font-bold text-white text-base">{data.workshop.title}</h4>
                            <div className="grid grid-cols-2 gap-3 text-center text-sm">
                                <div className="bg-slate-700/50 p-2 rounded"><p className="text-xs text-slate-300">إجمالي الإيرادات</p><p className="font-bold">{data.totalRevenue.toFixed(2)}</p></div>
                                <div className="bg-slate-700/50 p-2 rounded"><p className="text-xs text-slate-300">صافي الربح</p><p className="font-bold">{data.netProfit.toFixed(2)}</p></div>
                                <div className="bg-slate-700/50 p-2 rounded"><p className="text-xs text-slate-300">حصة المدربة</p><p className="font-bold">{data.trainerShare.toFixed(2)}</p></div>
                                <div className="bg-slate-700/50 p-2 rounded"><p className="text-xs text-slate-300">حصة الشركة</p><p className="font-bold">{data.companyShare.toFixed(2)}</p></div>
                                <div className="bg-sky-500/10 p-2 rounded"><p className="text-xs text-sky-300">إجمالي المدفوع</p><p className="font-bold">{data.totalPaidToTrainer.toFixed(2)}</p></div>
                                <div className={`${data.remainingForTrainer >= 0 ? 'bg-amber-500/10' : 'bg-red-500/10'} p-2 rounded`}><p className={`text-xs ${data.remainingForTrainer >= 0 ? 'text-amber-300' : 'text-red-300'}`}>المتبقي للمدربة</p><p className="font-bold">{data.remainingForTrainer.toFixed(2)}</p></div>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-600 pt-3 mt-3">
                                <div className="flex items-center gap-2">
                                    <label className="text-xs font-bold">نسبة المدربة:</label>
                                    <input type="number" value={data.workshop.trainerPercentage || 0} onChange={e => handleSavePayments(data.workshop.id, { payments: data.workshop.trainerPayments || [], percentage: parseInt(e.target.value) || 0 })} className="w-16 p-1 bg-slate-700 border border-slate-600 rounded-md text-center text-sm" min="0" max="100" /> %
                                </div>
                                <button onClick={() => setEditingPaymentsFor(data.workshop)} className="py-2 px-3 bg-sky-600 hover:bg-sky-500 rounded-md text-xs font-bold">إدارة الدفعات</button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full text-sm text-center text-white">
                        <thead className="text-yellow-300 uppercase tracking-wider font-bold text-xs">
                          <tr className="border-b-2 border-yellow-500/50 bg-black/20">
                            <th className="py-3 px-2 text-right">الورشة</th>
                            <th className="py-3 px-2">إجمالي الإيرادات</th>
                            <th className="py-3 px-2">صافي الربح</th>
                            <th className="py-3 px-2">نسبة المدربة</th>
                            <th className="py-3 px-2">حصة المدربة</th>
                            <th className="py-3 px-2">حصة الشركة</th>
                            <th className="py-3 px-2">إجمالي المدفوع للمدربة</th>
                            <th className="py-3 px-2">المتبقي للمدربة</th>
                            <th className="py-3 px-2">إدارة الدفعات</th>
                          </tr>
                        </thead>
                        <tbody className="font-semibold divide-y divide-slate-800">
                            {filteredWorkshopData.map(data => (<tr key={data.workshop.id} className="hover:bg-yellow-500/10 transition-colors">
                              <td className="py-3 px-2 text-right">{data.workshop.title}</td>
                              <td className="py-3 px-2">{data.totalRevenue.toFixed(2)}</td>
                              <td className="py-3 px-2">{data.netProfit.toFixed(2)}</td>
                              <td className="py-3 px-2"><input type="number" value={data.workshop.trainerPercentage || 0} onChange={e => handleSavePayments(data.workshop.id, { payments: data.workshop.trainerPayments || [], percentage: parseInt(e.target.value) || 0 })} className="w-20 p-1 bg-slate-700/50 border border-slate-600 rounded-md text-center" min="0" max="100" /> %</td>
                              <td className="py-3 px-2 font-bold">{data.trainerShare.toFixed(2)}</td>
                              <td className="py-3 px-2 font-bold">{data.companyShare.toFixed(2)}</td>
                              <td className="py-3 px-2 text-sky-300">{data.totalPaidToTrainer.toFixed(2)}</td>
                              <td className={`py-3 px-2 font-bold ${data.remainingForTrainer >= 0 ? 'text-amber-400' : 'text-red-500'}`}>{data.remainingForTrainer.toFixed(2)}</td>
                              <td className="py-3 px-2"><button onClick={() => setEditingPaymentsFor(data.workshop)} className="py-1 px-3 bg-sky-600 hover:bg-sky-500 rounded-md text-xs font-bold">إدارة الدفعات</button></td>
                            </tr>))}
                        </tbody>
                    </table>
                </div>
            </div>
            {editingPaymentsFor && (<PaymentsModal workshop={editingPaymentsFor} initialPayments={editingPaymentsFor.trainerPayments || []} initialPercentage={editingPaymentsFor.trainerPercentage || 0} onClose={() => setEditingPaymentsFor(null)} onSave={handleSavePayments} />)}
        </div>
    );
};


// ====================================================================================
// 2. BOUTIQUE REVENUE TAB
// ====================================================================================

const BoutiqueRevenueTab: React.FC = () => {
    const { users, products } = useUser();

    const boutiqueData = useMemo(() => {
        const completedOrders = users.flatMap(u => u.orders).filter(o => o.status === OrderStatus.COMPLETED);
        
        let totalRevenue = 0;
        let totalTax = 0;
        let platformNetRevenue = 0;
        let totalOwnerShares = 0;
        const ownerSharesBreakdown: { [ownerId: number]: { ownerName: string; share: number } } = {};

        completedOrders.forEach(order => {
            totalRevenue += order.totalAmount;
            totalTax += order.taxAmount;

            order.products.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                if (product) {
                    const netPrice = item.price * item.quantity; // Price in order is already net
                    if (product.ownerId && product.ownerPercentage) {
                        const ownerShare = netPrice * (product.ownerPercentage / 100);
                        totalOwnerShares += ownerShare;
                        platformNetRevenue += netPrice - ownerShare;

                        if (!ownerSharesBreakdown[product.ownerId]) {
                            const owner = users.find(u => u.id === product.ownerId);
                            ownerSharesBreakdown[product.ownerId] = { ownerName: owner?.fullName || `Owner ID ${product.ownerId}`, share: 0 };
                        }
                        ownerSharesBreakdown[product.ownerId].share += ownerShare;
                    } else {
                        platformNetRevenue += netPrice;
                    }
                }
            });
        });
        
        const netRevenue = totalRevenue - totalTax;

        return {
            totalRevenue, totalTax, netRevenue, orderCount: completedOrders.length, platformNetRevenue, totalOwnerShares, ownerSharesBreakdown: Object.values(ownerSharesBreakdown)
        };
    }, [users, products]);

    const handleExcelExport = () => {
        const dataToExport = boutiqueData.ownerSharesBreakdown.map(item => ({
            'صاحب المنتج': item.ownerName,
            'إجمالي الحصة': item.share.toFixed(2),
        }));

        const totalRow = {
            'صاحب المنتج': 'الإجمالي',
            'إجمالي الحصة': boutiqueData.totalOwnerShares.toFixed(2),
        };

        const worksheet = XLSX.utils.json_to_sheet([...dataToExport, totalRow]);
        worksheet['!cols'] = [{ wch: 30 }, { wch: 20 }];
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Boutique Shares');
        XLSX.writeFile(workbook, `Boutique_Shares_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const platformNetProfit = boutiqueData.netRevenue - boutiqueData.totalOwnerShares;
    
    return (
        <div className="space-y-6">
            <div className="text-right text-xs text-slate-400 mb-2">
                ملخص لعدد {boutiqueData.orderCount} طلب مكتمل.
            </div>
            
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <table className="min-w-full text-sm text-white">
                    <thead className="text-yellow-300 uppercase font-bold text-xs">
                        <tr className="border-b-2 border-yellow-500/50">
                            <th className="py-3 px-2 text-right">البند</th>
                            <th className="py-3 px-2 text-center">المبلغ (درهم)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700 font-semibold">
                        <tr className="hover:bg-yellow-500/10"><td className="py-3 px-2">إجمالي إيرادات البوتيك (شامل الضريبة)</td><td className="py-3 px-2 text-center">{boutiqueData.totalRevenue.toFixed(2)}</td></tr>
                        <tr className="hover:bg-yellow-500/10"><td className="py-3 px-2">إجمالي ضريبة القيمة المضافة (5%)</td><td className="py-3 px-2 text-center">{boutiqueData.totalTax.toFixed(2)}</td></tr>
                        <tr className="hover:bg-yellow-500/10"><td className="py-3 px-2">صافي الإيرادات (بعد الضريبة)</td><td className="py-3 px-2 text-center">{boutiqueData.netRevenue.toFixed(2)}</td></tr>
                        <tr className="hover:bg-yellow-500/10"><td className="py-3 px-2">إجمالي حصص أصحاب المنتجات</td><td className="py-3 px-2 text-center text-red-400">-{boutiqueData.totalOwnerShares.toFixed(2)}</td></tr>
                        <tr className="bg-green-500/10 font-bold text-base"><td className="py-4 px-2">صافي ربح المنصة من البوتيك</td><td className="py-4 px-2 text-center text-green-300">{platformNetProfit.toFixed(2)}</td></tr>
                    </tbody>
                </table>
            </div>

             {boutiqueData.ownerSharesBreakdown.length > 0 && (
                <div className="bg-black/20 p-4 rounded-xl border border-slate-700/50">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-base font-bold text-fuchsia-300">توزيع حصص أصحاب المنتجات</h3>
                        <button onClick={handleExcelExport} className="flex items-center gap-x-2 bg-slate-700/70 hover:bg-slate-600/70 text-white font-bold py-2 px-3 rounded-lg text-xs">
                            <DownloadIcon className="w-4 h-4"/><span>تصدير Excel</span>
                        </button>
                    </div>
                     <div className="overflow-x-auto">
                        <table className="min-w-full text-sm text-center text-white">
                            <thead className="text-yellow-300 uppercase tracking-wider font-bold text-xs">
                              <tr className="border-b-2 border-yellow-500/50 bg-black/20">
                                <th className="py-3 px-2 text-right">صاحب المنتج</th>
                                <th className="py-3 px-2">إجمالي الحصة</th>
                              </tr>
                            </thead>
                            <tbody className="font-semibold divide-y divide-slate-800">
                                {boutiqueData.ownerSharesBreakdown.map(item => (
                                    <tr key={item.ownerName} className="hover:bg-yellow-500/10 transition-colors"><td className="py-4 px-2 text-right">{item.ownerName}</td><td className="py-4 px-2">{item.share.toFixed(2)}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
             )}
        </div>
    );
};


// ====================================================================================
// 3. EXPENSES & TAXES TAB
// ====================================================================================

const ExpensesTaxesTab: React.FC<{ profitData: any }> = ({ profitData }) => {
    const { expenses, users, workshops, consultationRequests, products } = useUser();
    const [isExpensesModalOpen, setIsExpensesModalOpen] = useState(false);
    const [isPaidTaxModalOpen, setIsPaidTaxModalOpen] = useState(false);
    const [isCollectedTaxModalOpen, setIsCollectedTaxModalOpen] = useState(false);
    const [isAnnualTaxModalOpen, setIsAnnualTaxModalOpen] = useState(false);
  
    const totalRevenue = useMemo(() => {
        const workshopRevenue = users.flatMap(u => u.isDeleted ? [] : u.subscriptions)
            .filter(sub => (sub.status === SubscriptionStatus.ACTIVE || sub.status === SubscriptionStatus.TRANSFERRED) && sub.isApproved !== false)
            .reduce((sum, sub) => sum + (parseFloat(String(sub.pricePaid)) || 0), 0);
        
        const consultationRevenue = consultationRequests
            .filter(req => req.status === 'PAID')
            .reduce((sum, req) => sum + (req.fee || 0), 0);
        
        const boutiqueRevenue = users.flatMap(u => u.orders)
            .filter(o => o.status === OrderStatus.COMPLETED)
            .reduce((sum, order) => sum + order.totalAmount, 0);

        return workshopRevenue + consultationRevenue + boutiqueRevenue;
    }, [users, workshops, consultationRequests, products]);
    
    const totalExpenses = useMemo(() => {
      return expenses.filter(exp => !exp.isDeleted).reduce((sum, exp) => sum + (parseFloat(String(exp.amount)) || 0), 0);
    }, [expenses]);
  
    const taxExpense = useMemo(() => {
      const totalAmountWithVat = expenses
        .filter(exp => !exp.isDeleted && exp.includesVat !== false)
        .reduce((sum, exp) => sum + (parseFloat(String(exp.amount)) || 0), 0);
      return totalAmountWithVat - (totalAmountWithVat / 1.05);
    }, [expenses]);
  
    const taxIncome = totalRevenue - (totalRevenue / 1.05);
    const annualTax = profitData.totalPlatformNetProfit * 0.09;
  
    return (
      <>
        <div className="space-y-8">
            <div>
                <p className="text-sm text-slate-400 mb-6">إدارة المصروفات التشغيلية وتقارير الضرائب.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button onClick={() => setIsExpensesModalOpen(true)} className="p-4 rounded-lg text-right transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg bg-pink-500/10 border border-pink-500/30 hover:border-pink-500 hover:shadow-pink-500/20">
                        <div className="flex justify-between items-start"><h3 className="font-bold text-white">المصروفات</h3><ArrowCircleDownIcon className="w-6 h-6 text-pink-400" /></div>
                        <p className="text-2xl font-bold text-white mt-2">{totalExpenses.toFixed(2)}</p>
                    </button>
                    <button onClick={() => setIsCollectedTaxModalOpen(true)} className="p-4 rounded-lg text-right transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg bg-pink-500/10 border border-pink-500/30 hover:border-pink-500 hover:shadow-pink-500/20">
                        <div className="flex justify-between items-start"><h3 className="font-bold text-white">الضريبه المستردة</h3><ReceiptTaxIcon className="w-6 h-6 text-pink-400" /></div>
                        <p className="text-2xl font-bold text-white mt-2">{taxExpense.toFixed(2)}</p>
                    </button>
                    <button onClick={() => setIsPaidTaxModalOpen(true)} className="p-4 rounded-lg text-right transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg bg-sky-500/10 border border-sky-500/30 hover:border-sky-500 hover:shadow-sky-500/20">
                        <div className="flex justify-between items-start"><h3 className="font-bold text-white">ضريبة القيمة المضافة</h3><ReceiptTaxIcon className="w-6 h-6 text-sky-400" /></div>
                        <p className="text-2xl font-bold text-white mt-2">{taxIncome.toFixed(2)}</p>
                    </button>
                    <button onClick={() => setIsAnnualTaxModalOpen(true)} className="p-4 rounded-lg text-right transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg bg-teal-500/10 border border-teal-500/30 hover:border-teal-500 hover:shadow-teal-500/20">
                        <div className="flex justify-between items-start"><h3 className="font-bold text-white">الضريبة السنوية (9%)</h3><ReceiptTaxIcon className="w-6 h-6 text-teal-400" /></div>
                        <p className="text-2xl font-bold text-white mt-2">{annualTax.toFixed(2)}</p>
                    </button>
                </div>
            </div>
        </div>
        
        {isExpensesModalOpen && (<ExpensesModal isOpen={isExpensesModalOpen} onClose={() => setIsExpensesModalOpen(false)} />)}
        {isPaidTaxModalOpen && (<PaidTaxReportModal isOpen={isPaidTaxModalOpen} onClose={() => setIsPaidTaxModalOpen(false)} />)}
        {isCollectedTaxModalOpen && (<CollectedTaxReportModal isOpen={isCollectedTaxModalOpen} onClose={() => setIsCollectedTaxModalOpen(false)} />)}
        {isAnnualTaxModalOpen && (
            <AnnualTaxReportModal 
                isOpen={isAnnualTaxModalOpen}
                onClose={() => setIsAnnualTaxModalOpen(false)}
                workshopProfit={profitData.totalWorkshopNetProfit}
                consultationProfit={profitData.totalConsultationNetRevenue}
                boutiqueProfit={profitData.totalBoutiqueNetProfit}
            />
        )}
      </>
    );
};


// ====================================================================================
// 4. MAIN FINANCIAL CENTER PAGE COMPONENT
// ====================================================================================

interface FinancialCenterPageProps {
    showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

const FinancialCenterPage: React.FC<FinancialCenterPageProps> = ({ showToast }) => {
    const { users, workshops, expenses, products, consultationRequests } = useUser();
    const { t } = useAdminTranslation();
    const [activeTab, setActiveTab] = useState<'profits' | 'boutique' | 'expenses'>('profits');

    const profitData = useMemo(() => {
        const completedOrders = users.flatMap(u => u.orders).filter(o => o.status === OrderStatus.COMPLETED);
        const workshopData = workshops.filter(w => !w.isDeleted).map(workshop => {
            const subscriptions = users.flatMap(u => u.subscriptions.filter(s => s.workshopId === workshop.id && (s.status === SubscriptionStatus.ACTIVE || s.status === SubscriptionStatus.TRANSFERRED) && s.isApproved !== false));
            const totalRevenue = subscriptions.reduce((sum, s) => sum + (s.pricePaid || 0), 0);
            const revenueExcludingTax = totalRevenue / 1.05;
            const workshopExpenses = expenses.filter(e => e.workshopId === workshop.id && !e.isDeleted).reduce((sum, e) => sum + (e.includesVat !== false ? e.amount / 1.05 : e.amount), 0);
            const netProfit = revenueExcludingTax - workshopExpenses;
            const trainerPercentage = workshop.trainerPercentage || 0;
            const trainerShare = netProfit * (trainerPercentage / 100);
            const companyShare = netProfit - trainerShare;
            return { companyShare };
        });
        const totalWorkshopNetProfit = workshopData.reduce((sum, data) => sum + data.companyShare, 0);
        const totalConsultationNetRevenue = consultationRequests.filter(req => req.status === 'PAID').reduce((sum, req) => sum + (req.fee || 0) / 1.05, 0);
        let totalBoutiqueNetProfit = 0;
        completedOrders.forEach(order => {
            order.products.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                const itemNetRevenue = item.price * item.quantity;
                if (product && product.ownerId && product.ownerPercentage) {
                    const ownerShare = itemNetRevenue * (product.ownerPercentage / 100);
                    totalBoutiqueNetProfit += itemNetRevenue - ownerShare;
                } else {
                    totalBoutiqueNetProfit += itemNetRevenue;
                }
            });
        });
        const totalPlatformNetProfit = totalWorkshopNetProfit + totalConsultationNetRevenue + totalBoutiqueNetProfit;
        return { totalWorkshopNetProfit, totalConsultationNetRevenue, totalBoutiqueNetProfit, totalPlatformNetProfit };
    }, [users, workshops, expenses, products, consultationRequests]);

    const tabButtonClass = (tabName: 'profits' | 'boutique' | 'expenses') => `py-3 px-4 text-sm font-bold border-b-2 flex items-center gap-x-2 ${activeTab === tabName ? 'text-white border-fuchsia-500' : 'text-slate-400 border-transparent hover:text-white'}`;

    return (
        <div className="space-y-6">
            <header className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white flex items-center gap-x-3"><ChartBarIcon className="w-7 h-7 text-sky-300" /><span>{t('financialCenter.title')}</span></h2>
            </header>

            <div className="border-b border-slate-700/50">
                <nav className="-mb-px flex flex-wrap gap-x-6 gap-y-2">
                    <button onClick={() => setActiveTab('profits')} className={tabButtonClass('profits')}>
                        <ChartBarIcon className="w-5 h-5"/><span>{t('financialCenter.workshopReports')}</span>
                    </button>
                    <button onClick={() => setActiveTab('boutique')} className={tabButtonClass('boutique')}>
                        <ArchiveBoxIcon className="w-5 h-5"/><span>{t('financialCenter.boutiqueSummary')}</span>
                    </button>
                    <button onClick={() => setActiveTab('expenses')} className={tabButtonClass('expenses')}>
                        <ReceiptTaxIcon className="w-5 h-5"/><span>{t('financialCenter.expensesAndTaxes')}</span>
                    </button>
                </nav>
            </div>
            
            <div className="bg-black/20 p-4 rounded-b-lg border border-t-0 border-slate-700/50">
                {activeTab === 'profits' && <TrainerFinancialReportTab showToast={showToast} />}
                {activeTab === 'boutique' && <BoutiqueRevenueTab />}
                {activeTab === 'expenses' && <ExpensesTaxesTab profitData={profitData}/>}
            </div>
        </div>
    );
};

export default FinancialCenterPage;
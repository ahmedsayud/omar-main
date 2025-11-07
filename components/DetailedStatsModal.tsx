import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { CloseIcon, DownloadIcon, ChevronDownIcon, PrintIcon } from './icons';
import { SubscriptionStatus, Package } from '../types';

declare const XLSX: any;

interface DetailedStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PackageStats {
  packageName: string;
  subscribers: number;
  revenue: number;
}

interface WorkshopStats {
  workshopId: number;
  workshopTitle: string;
  totalSubscribers: number;
  totalRevenue: number;
  packages: { [key: number]: PackageStats };
  subscribersWithoutPackage: number;
  revenueWithoutPackage: number;
}

const DetailedStatsModal: React.FC<DetailedStatsModalProps> = ({ isOpen, onClose }) => {
  const { users, workshops } = useUser();
  const [selectedWorkshopId, setSelectedWorkshopId] = useState('');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
            setIsExportMenuOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  useEffect(() => {
      if(isOpen) {
          setSelectedWorkshopId('');
      }
  }, [isOpen]);

  const detailedStats = useMemo(() => {
    const statsByWorkshop: { [key: number]: WorkshopStats } = {};

    workshops.forEach(workshop => {
      if (!workshop.isDeleted) {
        statsByWorkshop[workshop.id] = {
          workshopId: workshop.id,
          workshopTitle: workshop.title,
          totalSubscribers: 0,
          totalRevenue: 0,
          packages: {},
          subscribersWithoutPackage: 0,
          revenueWithoutPackage: 0,
        };
        workshop.packages?.forEach(pkg => {
          statsByWorkshop[workshop.id].packages[pkg.id] = {
            packageName: pkg.name,
            subscribers: 0,
            revenue: 0,
          };
        });
      }
    });

    users.forEach(user => {
      if (!user.isDeleted) {
        user.subscriptions.forEach(sub => {
          if ((sub.status === SubscriptionStatus.ACTIVE || sub.status === SubscriptionStatus.TRANSFERRED) && sub.isApproved !== false) {
            const workshopStats = statsByWorkshop[sub.workshopId];
            if (workshopStats) {
              const price = sub.pricePaid || 0;
              workshopStats.totalSubscribers += 1;
              workshopStats.totalRevenue += price;

              if (sub.packageId && workshopStats.packages[sub.packageId]) {
                workshopStats.packages[sub.packageId].subscribers += 1;
                workshopStats.packages[sub.packageId].revenue += price;
              } else {
                workshopStats.subscribersWithoutPackage += 1;
                workshopStats.revenueWithoutPackage += price;
              }
            }
          }
        });
      }
    });

    return Object.values(statsByWorkshop);
  }, [users, workshops]);

  const selectedWorkshopStats = useMemo(() => {
    if (!selectedWorkshopId) return null;
    return detailedStats.find(stats => stats.workshopId === parseInt(selectedWorkshopId));
  }, [detailedStats, selectedWorkshopId]);
  
  const handleExport = (format: 'excel' | 'pdf') => {
      setIsExportMenuOpen(false);
      if (!selectedWorkshopStats) return;

      const workshopTitle = selectedWorkshopStats.workshopTitle.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `Stats_${workshopTitle}_${new Date().toISOString().split('T')[0]}`;

      if (format === 'excel') {
          handleExcelExport(filename);
      } else {
          handlePdfExport(filename);
      }
  };

  const handleExcelExport = (filename: string) => {
    if (!selectedWorkshopStats) return;
    
    const dataToExport: {Type: string, Subscribers: number, Revenue: number}[] = [];
    Object.values(selectedWorkshopStats.packages).forEach((pkg: PackageStats) => {
        dataToExport.push({ 'Type': pkg.packageName, 'Subscribers': pkg.subscribers, 'Revenue': pkg.revenue });
    });
    if (selectedWorkshopStats.subscribersWithoutPackage > 0) {
        dataToExport.push({ 'Type': 'Without Package', 'Subscribers': selectedWorkshopStats.subscribersWithoutPackage, 'Revenue': selectedWorkshopStats.revenueWithoutPackage });
    }
    dataToExport.push({ 'Type': 'TOTAL', 'Subscribers': selectedWorkshopStats.totalSubscribers, 'Revenue': selectedWorkshopStats.totalRevenue });
    
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Statistics');
    
    worksheet['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 15 }];
    XLSX.writeFile(workbook, `${filename}.xlsx`);
  };

  const handlePdfExport = (filename: string) => {
    if (!selectedWorkshopStats) return;

    const packageRows = Object.values(selectedWorkshopStats.packages).map((pkg: PackageStats) => `
        <tr><td>${pkg.packageName}</td><td style="text-align: center;">${pkg.subscribers}</td><td style="text-align: center;">${pkg.revenue.toFixed(2)}</td></tr>
    `).join('');
    
    const withoutPackageRow = selectedWorkshopStats.subscribersWithoutPackage > 0 ? `
        <tr><td><i>Without Package</i></td><td style="text-align: center;">${selectedWorkshopStats.subscribersWithoutPackage}</td><td style="text-align: center;">${selectedWorkshopStats.revenueWithoutPackage.toFixed(2)}</td></tr>
    ` : '';
    
    const totalRow = `<tr style="font-weight: bold; background-color: #f2f2f2; color: black;"><td>TOTAL</td><td style="text-align: center;">${selectedWorkshopStats.totalSubscribers}</td><td style="text-align: center;">${selectedWorkshopStats.totalRevenue.toFixed(2)}</td></tr>`;

    const printWindow = window.open('', '', 'height=600,width=800');
    if (printWindow) {
        printWindow.document.write(`<html><head><title>${filename}</title><style>body { font-family: 'Noto Sans Arabic', sans-serif; direction: rtl; } table { width: 100%; border-collapse: collapse; font-size: 12px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: right; } th { background-color: #f2f2f2; color: black; } h1, h2 { text-align: right; }</style></head><body><h1>إحصائيات ورشة: ${selectedWorkshopStats.workshopTitle}</h1><h2>إجمالي الإيرادات: ${selectedWorkshopStats.totalRevenue.toFixed(2)}</h2><h2>إجمالي المشتركين: ${selectedWorkshopStats.totalSubscribers}</h2><table><thead><tr><th>الباقة</th><th style="text-align: center;">عدد المشتركين</th><th style="text-align: center;">الإيرادات</th></tr></thead><tbody>${packageRows}${withoutPackageRow}${totalRow}</tbody></table></body></html>`);
        printWindow.document.close();
        printWindow.focus();
    }
  };

  if (!isOpen) return null;

  const numberClass = "text-white font-bold text-lg";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-70 p-4">
      <div className="bg-slate-900 text-white rounded-lg shadow-2xl w-full max-w-4xl border border-yellow-500/50 max-h-[90vh] flex flex-col">
        <header className="p-4 flex justify-between items-center border-b border-yellow-500/50 flex-shrink-0">
          <h2 className="text-xl font-bold text-yellow-300 tracking-wider">إحصائيات تفصيلية</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
        </header>
        <div className="p-6 overflow-y-auto space-y-4">
            <div className="flex items-center gap-4">
                <select 
                    value={selectedWorkshopId} 
                    onChange={e => setSelectedWorkshopId(e.target.value)}
                    className="flex-grow p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-yellow-500 focus:border-yellow-500 text-sm font-bold"
                >
                    <option value="">-- اختر ورشة لعرض الإحصائيات --</option>
                    {workshops.filter(w => !w.isDeleted).map(w => (
                        <option key={w.id} value={w.id}>{w.title}</option>
                    ))}
                </select>
                <div className="relative" ref={exportMenuRef}>
                    <button onClick={() => setIsExportMenuOpen(prev => !prev)} disabled={!selectedWorkshopId} className="flex items-center gap-x-2 bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-md transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                        <span>تصدير</span><ChevronDownIcon className="w-4 h-4" />
                    </button>
                    {isExportMenuOpen && (<div className="absolute left-0 mt-2 w-40 bg-slate-800 border border-slate-600 rounded-md shadow-lg z-10"><ul><li><button onClick={() => handleExport('excel')} className="w-full text-right px-4 py-2 text-sm font-bold hover:bg-yellow-500/20 flex items-center gap-x-2"><DownloadIcon className="w-4 h-4" /> <span>EXCEL</span></button></li><li><button onClick={() => handleExport('pdf')} className="w-full text-right px-4 py-2 text-sm font-bold hover:bg-yellow-500/20 flex items-center gap-x-2"><PrintIcon className="w-4 h-4" /> <span>PDF</span></button></li></ul></div>)}
                </div>
            </div>

            {selectedWorkshopStats ? (
              <div className="bg-black/20 p-4 rounded-lg">
                <div className="flex justify-between items-center border-b border-yellow-500/30 pb-2 mb-3">
                  <h4 className="text-lg font-bold text-yellow-300">{selectedWorkshopStats.workshopTitle}</h4>
                  <div className="text-right text-sm">
                    <p>الإجمالي: <span className={numberClass}>{selectedWorkshopStats.totalRevenue.toFixed(2)}</span></p>
                    <p>المشتركون: <span className={numberClass}>{selectedWorkshopStats.totalSubscribers}</span></p>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-center">
                      <thead><tr className="border-b-2 border-yellow-500/30"><th className="py-3 px-2 font-bold text-white text-center">الباقة</th><th className="py-3 px-2 font-bold text-white text-center">عدد المشتركين</th><th className="py-3 px-2 font-bold text-white text-center">الإيرادات</th></tr></thead>
                      <tbody>
                          {Object.values(selectedWorkshopStats.packages).map((pkg: PackageStats, idx) => (
                              <tr key={idx} className="border-b border-yellow-500/20"><td className="py-3 px-2 font-bold text-white text-sm text-center">{pkg.packageName}</td><td className={`py-3 px-2 text-center ${numberClass}`}>{pkg.subscribers}</td><td className={`py-3 px-2 text-center ${numberClass}`}>{pkg.revenue.toFixed(2)}</td></tr>
                          ))}
                          {selectedWorkshopStats.subscribersWithoutPackage > 0 && (
                              <tr className="border-b border-yellow-500/20"><td className="py-3 px-2 font-bold text-white text-sm text-center">بدون باقة (سعر أساسي/مسجلة)</td><td className={`py-3 px-2 text-center ${numberClass}`}>{selectedWorkshopStats.subscribersWithoutPackage}</td><td className={`py-3 px-2 text-center ${numberClass}`}>{selectedWorkshopStats.revenueWithoutPackage.toFixed(2)}</td></tr>
                          )}
                      </tbody>
                  </table>
                </div>
              </div>
            ) : ( <div className="text-center p-8"><p className="font-bold">{selectedWorkshopId === '' ? 'يرجى اختيار ورشة لعرض بياناتها.' : 'لا توجد بيانات لهذه الورشة.'}</p></div> )}
        </div>
      </div>
      <style>{`.z-70 { z-index: 70; }`}</style>
    </div>
  );
};

export default DetailedStatsModal;
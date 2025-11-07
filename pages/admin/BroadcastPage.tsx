import React, { useState, useRef, useMemo } from 'react';
import { useUser } from '../../context/UserContext';
import { User, Workshop, BroadcastRecipient } from '../../types';
import { PaperAirplaneIcon, EnvelopeIcon, BellIcon, EyeIcon, DownloadIcon, ChevronDownIcon, WhatsAppIcon, VideoIcon, DocumentTextIcon, UserIcon, TrashIcon, LinkIcon, PrintIcon, CloseIcon } from '../../components/icons';
import TestEmailViewerModal from '../../components/TestEmailViewerModal';
// FIX: Changed default import of ConfirmationModal to a named import.
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { sendWhatsAppMessage } from '../../services/whatsappService';
import { fileToDataUrl, normalizePhoneNumber, printHtml } from '../../utils';
import { GULF_COUNTRIES, ARAB_COUNTRIES } from '../../constants';
import { useAdminTranslation } from './AdminTranslationContext';

declare const XLSX: any;

const WHATSAPP_TEMPLATES: { [key: string]: string } = {
  recorded_announcement: `رياحين دكتورة أمل العتيبي

متوفر الأن الإشتراك والتحويل في ورش الاونلاين المسجله
من خلال المنصة التالية …

https://www.nawayaevent.com/courses.php#record_events

•⁠ اختر الورشة
•⁠ سجل بالموقع اذا كنت ضيف جديد (اذا لم يكن لديك حساب) / سجل الدخول اذا كنت مستخدم (لديك حساب من قبل)
•⁠ قم بالتحويل
•⁠ ارسل صورة من التحويل لرقم الواتساب

ملاحظات:
•⁠ الورشة سوف تكون متاحة شهر من تاريخ الإشتراك بعدد دخول لا محدود خلال شهر فقط.

دمتم بخير`
};


// Simplified rich text editor toolbar
const EditorToolbar: React.FC<{ editorRef: React.RefObject<HTMLDivElement> }> = ({ editorRef }) => {
    const applyStyle = (command: string, value?: string) => {
        document.execCommand(command, false, value);
        editorRef.current?.focus();
    };
    return (
        <div className="flex items-center gap-x-2 p-2 bg-slate-800/50 rounded-t-lg border-b border-slate-700">
            <button type="button" onClick={() => applyStyle('bold')} className="p-2 rounded hover:bg-slate-700"><strong>B</strong></button>
            <button type="button" onClick={() => applyStyle('italic')} className="p-2 rounded hover:bg-slate-700"><em>I</em></button>
            <button type="button" onClick={() => applyStyle('underline')} className="p-2 rounded hover:bg-slate-700"><u>U</u></button>
            <button type="button" onClick={() => {
                const url = prompt('Enter link URL:');
                if (url) applyStyle('createLink', url);
            }} className="p-2 rounded hover:bg-slate-700">Link</button>
        </div>
    );
};


interface BroadcastPageProps {
  showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

const BroadcastPage: React.FC<BroadcastPageProps> = ({ showToast }) => {
  const { users, workshops, drhopeData, addBroadcastToHistory, broadcastHistory, addNotificationForMultipleUsers } = useUser();
  const { t } = useAdminTranslation();
  
  const [channel, setChannel] = useState<'email' | 'notification' | 'whatsapp'>('email');
  const [audienceSelection, setAudienceSelection] = useState('all');
  const [individualRecipients, setIndividualRecipients] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');

  const [subject, setSubject] = useState('');
  const [notificationMessage, setNotificationMessage] = useState('');
  const [whatsappTitle, setWhatsappTitle] = useState('');
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [whatsappAttachment, setWhatsappAttachment] = useState<{ dataUrl: string; file: File } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const whatsappMessageRef = useRef<HTMLTextAreaElement>(null);
  
  const [testEmail, setTestEmail] = useState('info@nawayaevent.com');
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [viewingCampaignHtml, setViewingCampaignHtml] = useState('');
  const [confirmationState, setConfirmationState] = useState({ isOpen: false, onConfirm: () => {} });
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
            setIsExportMenuOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allCountries = [...GULF_COUNTRIES, ...ARAB_COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'ar'));

  const getRecipients = (): User[] => {
    if (audienceSelection === 'all') {
      return users.filter(u => !u.isDeleted);
    } else if (audienceSelection === 'individual') {
        return individualRecipients;
    } else if (audienceSelection.startsWith('country_')) {
        const countryCode = audienceSelection.split('_')[1].replace('+', '');
        return users.filter(u => 
            !u.isDeleted && normalizePhoneNumber(u.phone).startsWith(countryCode)
        );
    } else {
      const workshopId = parseInt(audienceSelection, 10);
      return users.filter(u => 
        !u.isDeleted && u.subscriptions.some(s => s.workshopId === workshopId && s.isApproved !== false)
      );
    }
  };
  
  const recipients = getRecipients();
  
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 16 * 1024 * 1024) { // 16MB limit, common for WhatsApp
            showToast('حجم الملف كبير جداً. الحد الأقصى 16 ميجابايت.', 'error');
            return;
        }
        const dataUrl = await fileToDataUrl(file);
        setWhatsappAttachment({ dataUrl, file });
    }
  };

  const handleRemoveAttachment = () => {
    setWhatsappAttachment(null);
    const fileInput = document.getElementById('whatsapp-attachment-input') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const searchedUsers = useMemo(() => {
    if (!userSearch) return [];
    const lowercasedSearch = userSearch.toLowerCase();
    const normalizedPhoneSearch = normalizePhoneNumber(userSearch);
    const existingIds = new Set(individualRecipients.map(u => u.id));
    return users.filter(u => 
        !u.isDeleted && !existingIds.has(u.id) && (
            u.fullName.toLowerCase().includes(lowercasedSearch) ||
            (normalizedPhoneSearch && normalizePhoneNumber(u.phone).includes(normalizedPhoneSearch))
        )
    ).slice(0, 5);
  }, [userSearch, users, individualRecipients]);

  const addIndividualRecipient = (user: User) => {
      setIndividualRecipients(prev => [...prev, user]);
      setUserSearch('');
  };

  const removeIndividualRecipient = (userId: number) => {
      setIndividualRecipients(prev => prev.filter(u => u.id !== userId));
  };
  
  const handleInsertLink = () => {
    const url = prompt('الرجاء إدخال الرابط (URL):', 'https://');
    if (url && whatsappMessageRef.current) {
      const { selectionStart, selectionEnd, value } = whatsappMessageRef.current;
      const newText = value.substring(0, selectionStart) + url + value.substring(selectionEnd);
      setWhatsappMessage(newText);
    }
  };
  
  const renderWithLinks = (text: string) => {
    if (!text) return '';
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.split(urlRegex).map((part, i) => {
        if (part.match(urlRegex)) {
            // In the preview, we can't use real <a> tags, so we style a span
            return <span key={i} className="text-blue-500 underline">{part}</span>;
        }
        return part;
    });
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const templateKey = e.target.value;
    if (templateKey && WHATSAPP_TEMPLATES[templateKey]) {
        setWhatsappMessage(WHATSAPP_TEMPLATES[templateKey]);
    }
    // Reset select to default option to allow re-selection
    e.target.value = "";
  };


  const handleSend = () => {
    if (recipients.length === 0) {
      showToast('لا يوجد مستلمون في الجمهور المستهدف.', 'warning');
      return;
    }

    setConfirmationState({
        isOpen: true,
        onConfirm: () => {
            const isPersonalized = 
                (channel === 'email' && (editorRef.current?.innerHTML.includes('{{USER_NAME}}') || subject.includes('{{USER_NAME}}'))) ||
                (channel === 'notification' && notificationMessage.includes('{{USER_NAME}}')) ||
                (channel === 'whatsapp' && (whatsappMessage.includes('{{USER_NAME}}') || whatsappTitle.includes('{{USER_NAME}}')));

            recipients.forEach(recipient => {
                if (channel === 'email') {
                    const messageHtml = editorRef.current?.innerHTML || '';
                    if (!subject || !messageHtml) {
                      showToast('يرجى إدخال الموضوع ومحتوى الرسالة.', 'error');
                      setConfirmationState({ isOpen: false, onConfirm: () => {} });
                      return;
                    }
                    const personalizedSubject = subject.replace(/\{\{USER_NAME\}\}/g, recipient.fullName);
                    const personalizedHtml = messageHtml.replace(/\{\{USER_NAME\}\}/g, recipient.fullName);
                    console.log(`--- SIMULATING PERSONALIZED EMAIL SEND ---`);
                    console.log(`To: ${recipient.email}, Subject: ${personalizedSubject}, Body: [HTML CONTENT]`);
                } else if (channel === 'notification') {
                    if (!notificationMessage) {
                        showToast('يرجى إدخال نص الإشعار.', 'error');
                        setConfirmationState({ isOpen: false, onConfirm: () => {} });
                        return;
                    }
                    const personalizedMessage = notificationMessage.replace(/\{\{USER_NAME\}\}/g, recipient.fullName);
                    addNotificationForMultipleUsers([recipient.id], personalizedMessage);
                } else if (channel === 'whatsapp') {
                    if (!whatsappMessage && !whatsappAttachment) {
                        showToast('يرجى إدخال نص رسالة أو إضافة مرفق.', 'error');
                        setConfirmationState({ isOpen: false, onConfirm: () => {} });
                        return;
                    }
                    const personalizedTitle = whatsappTitle.replace(/\{\{USER_NAME\}\}/g, recipient.fullName.split(' ')[0]);
                    const personalizedMessage = whatsappMessage.replace(/\{\{USER_NAME\}\}/g, recipient.fullName.split(' ')[0]);
                    
                    const fullMessage = personalizedTitle 
                        ? `*${personalizedTitle}*\n\n${personalizedMessage}` 
                        : personalizedMessage;

                    sendWhatsAppMessage(
                        recipient.phone, 
                        fullMessage,
                        whatsappAttachment ? { url: whatsappAttachment.dataUrl, mimeType: whatsappAttachment.file.type } : undefined
                    );
                }
            });

            if (channel === 'email') {
                const messageHtml = editorRef.current?.innerHTML || '';
                const audienceOption = document.querySelector(`option[value="${audienceSelection}"]`);
                const audienceText = audienceSelection === 'individual' ? `مستخدمون محددون (${recipients.length})` : audienceOption ? audienceOption.textContent : 'جمهور مخصص';

                addBroadcastToHistory({
                    subject: isPersonalized ? `${subject} (رسالة مخصصة)` : subject,
                    messageHtml: messageHtml + (drhopeData.signature || ''),
                    targetAudience: audienceText || 'N/A',
                    recipients: recipients.map(u => ({ userId: u.id, fullName: u.fullName, email: u.email, status: 'Sent' })),
                    attachments: [],
                });
                showToast(`تم إرسال البريد بنجاح إلى ${recipients.length} مستلم.`, 'success');
                setSubject('');
                if(editorRef.current) editorRef.current.innerHTML = '';
            } else {
                 showToast(`تم إرسال الرسائل بنجاح إلى ${recipients.length} مستلم.`, 'success');
                if (channel === 'notification') setNotificationMessage('');
                if (channel === 'whatsapp') {
                    setWhatsappMessage('');
                    setWhatsappTitle('');
                    handleRemoveAttachment();
                }
            }
            
            setAudienceSelection('all');
            setIndividualRecipients([]);
            setConfirmationState({ isOpen: false, onConfirm: () => {} });
        }
    });
  };
  
  const viewHistoryCampaign = (html: string) => {
      setViewingCampaignHtml(html);
      setIsHistoryModalOpen(true);
  };
  
  const handleExcelExport = () => {
    setIsExportMenuOpen(false);
    const dataToExport = broadcastHistory.map(c => ({
        'التاريخ': new Date(c.timestamp).toLocaleString('ar-EG'),
        'الموضوع': c.subject,
        'الجمهور': c.targetAudience,
        'عدد المستلمين': c.recipients.length,
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    worksheet['!cols'] = [{ wch: 25 }, { wch: 40 }, { wch: 30 }, { wch: 15 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Broadcast History');
    XLSX.writeFile(workbook, `Broadcast_History_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handlePdfExport = () => {
    setIsExportMenuOpen(false);
    const tableRows = broadcastHistory.map(c => `
        <tr>
            <td>${new Date(c.timestamp).toLocaleString('ar-EG')}</td>
            <td>${c.subject}</td>
            <td>${c.targetAudience}</td>
            <td style="text-align: center;">${c.recipients.length}</td>
        </tr>
    `).join('');

    const htmlContent = `
        <html>
            <head>
                <title>سجل الرسائل المرسلة</title>
                <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;700&display=swap" rel="stylesheet">
                <style>
                    body { font-family: 'Noto Sans Arabic', sans-serif; direction: rtl; background-color: #f8fafc; margin: 0; padding: 20px; }
                    .report-container { width: 100%; margin: auto; }
                    .report-header { padding: 20px; background: linear-gradient(135deg, #4c1d95 0%, #5b21b6 50%, #c026d3 100%); color: white; border-radius: 8px 8px 0 0; text-align: right; }
                    .report-header h1 { margin: 0; font-size: 24px; }
                    table { width: 100%; border-collapse: collapse; font-size: 11px; background-color: white; }
                    th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: right; }
                    thead tr { background-color: #f3e8ff; color: #5b21b6; font-weight: bold; }
                    tbody tr:nth-child(even) { background-color: #f8fafc; }
                    .no-print { display: none; }
                    @page { size: A4 portrait; margin: 20mm; }
                </style>
            </head>
            <body>
                <div class="report-container">
                    <div class="report-header">
                        <h1>سجل الرسائل المرسلة</h1>
                    </div>
                    <table>
                        <thead><tr><th>التاريخ</th><th>الموضوع</th><th>الجمهور</th><th style="text-align: center;">عدد المستلمين</th></tr></thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                </div>
            </body>
        </html>`;
    
    printHtml(htmlContent, 'سجل الرسائل المرسلة');
  };
  
  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white">{t('broadcast.title')}</h2>
        <div className="flex items-center gap-x-4">
          <button onClick={() => setIsHistoryModalOpen(true)} className="text-sm font-bold text-slate-300 hover:underline">
            {t('broadcast.history')} ({broadcastHistory.length})
          </button>
        </div>
      </header>

      {/* Channel Selection */}
      <div className="flex items-center gap-x-2 bg-slate-800/60 p-1 rounded-lg w-fit">
        <button onClick={() => setChannel('email')} className={`flex items-center gap-x-2 px-3 py-1.5 text-xs font-bold rounded-md ${channel === 'email' ? 'bg-yellow-500/50 text-white' : 'hover:bg-slate-700/50'}`}><EnvelopeIcon className="w-4 h-4" /> <span>{t('broadcast.email')}</span></button>
        <button onClick={() => setChannel('notification')} className={`flex items-center gap-x-2 px-3 py-1.5 text-xs font-bold rounded-md ${channel === 'notification' ? 'bg-yellow-500/50 text-white' : 'hover:bg-slate-700/50'}`}><BellIcon className="w-4 h-4" /> <span>{t('broadcast.notification')}</span></button>
        <button onClick={() => setChannel('whatsapp')} className={`flex items-center gap-x-2 px-3 py-1.5 text-xs font-bold rounded-md ${channel === 'whatsapp' ? 'bg-yellow-500/50 text-white' : 'hover:bg-slate-700/50'}`}><WhatsAppIcon className="w-4 h-4" /> <span>{t('broadcast.whatsapp')}</span></button>
      </div>

      {/* Audience & Message */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-black/20 p-4 rounded-lg border border-slate-700/50">
            <h3 className="font-bold text-white mb-3">1. تحديد الجمهور ({recipients.length})</h3>
            <select value={audienceSelection} onChange={e => { setAudienceSelection(e.target.value); setIndividualRecipients([]); }} className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm">
              <option value="all">كل المستخدمين</option>
              <optgroup label="مشتركي الورش">
                {workshops.filter(w => !w.isDeleted).map(w => <option key={w.id} value={w.id.toString()}>{w.title}</option>)}
              </optgroup>
              <optgroup label="حسب الدولة">
                {allCountries.map(c => <option key={c.code} value={`country_${c.code}`}>{c.name}</option>)}
              </optgroup>
              <option value="individual">تحديد فردي</option>
            </select>
            {audienceSelection === 'individual' && (
              <div className="mt-4">
                <input type="text" value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="ابحث عن مستخدم..." className="w-full p-2 bg-slate-700/50 border border-slate-600 rounded-lg text-sm" />
                {searchedUsers.length > 0 && (
                  <div className="mt-1 bg-slate-800 border border-slate-600 rounded-b-lg max-h-40 overflow-y-auto">
                    {searchedUsers.map(u => <button key={u.id} type="button" onClick={() => addIndividualRecipient(u)} className="w-full text-right p-2 hover:bg-yellow-500/20 text-sm">{u.fullName}</button>)}
                  </div>
                )}
                <div className="mt-2 space-y-1">
                  {individualRecipients.map(u => (
                    <div key={u.id} className="flex items-center justify-between bg-slate-700/50 p-1.5 rounded-md text-sm">
                      <span>{u.fullName}</span>
                      <button type="button" onClick={() => removeIndividualRecipient(u.id)} className="p-1 rounded-full hover:bg-red-500/20"><TrashIcon className="w-4 h-4 text-red-400"/></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-2 bg-black/20 p-4 rounded-lg border border-slate-700/50">
          <h3 className="font-bold text-white mb-3">2. كتابة الرسالة</h3>
          {channel === 'email' && (
            <div className="space-y-3">
              <input type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="موضوع البريد الإلكتروني" className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm" />
              <EditorToolbar editorRef={editorRef} />
              <div ref={editorRef} contentEditable suppressContentEditableWarning className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-b-lg min-h-[200px]" />
              <div className="flex items-center gap-x-2 text-xs text-slate-400">
                <span>سيتم إلحاق توقيعك تلقائيًا.</span>
                <span className="text-yellow-400">{'{{USER_NAME}}'}</span>
                <span>لإضافة اسم المستخدم تلقائيًا.</span>
              </div>
            </div>
          )}
          {channel === 'notification' && (
            <div className="space-y-3">
              <textarea value={notificationMessage} onChange={e => setNotificationMessage(e.target.value)} placeholder="نص الإشعار..." className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg min-h-[150px] text-sm" />
              <div className="flex items-center gap-x-2 text-xs text-slate-400">
                <span className="text-yellow-400">{'{{USER_NAME}}'}</span>
                <span>لإضافة اسم المستخدم تلقائيًا.</span>
              </div>
            </div>
          )}
          {channel === 'whatsapp' && (
            <div className="space-y-3">
              <input type="text" value={whatsappTitle} onChange={e => setWhatsappTitle(e.target.value)} placeholder="عنوان الرسالة (اختياري، سيظهر بخط عريض)" className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm" />
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleInsertLink} className="p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm"><LinkIcon className="w-5 h-5"/></button>
                <select onChange={handleTemplateChange} defaultValue="" className="p-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm">
                  <option value="" disabled>اختر قالب جاهز</option>
                  <option value="recorded_announcement">إعلان ورشة مسجلة</option>
                </select>
              </div>
              <textarea ref={whatsappMessageRef} value={whatsappMessage} onChange={e => setWhatsappMessage(e.target.value)} placeholder="نص الرسالة..." className="w-full p-2 bg-slate-800/60 border border-slate-700 rounded-lg min-h-[200px] text-sm" />
              <div className="flex items-center gap-x-2 text-xs text-slate-400">
                <span className="text-yellow-400">{'{{USER_NAME}}'}</span>
                <span>لإضافة اسم المستخدم تلقائيًا.</span>
              </div>
              <div>
                <input type="file" id="whatsapp-attachment-input" onChange={handleFileChange} className="hidden" />
                {!whatsappAttachment ? (
                  <label htmlFor="whatsapp-attachment-input" className="cursor-pointer text-sm text-sky-400 hover:underline">
                    إضافة مرفق (صورة، فيديو، مستند)
                  </label>
                ) : (
                  <div className="flex items-center gap-x-2 text-sm bg-slate-700/50 p-2 rounded-lg">
                    <span>{whatsappAttachment.file.name}</span>
                    <button type="button" onClick={handleRemoveAttachment} className="p-1 rounded-full hover:bg-red-500/20"><TrashIcon className="w-4 h-4 text-red-400"/></button>
                  </div>
                )}
              </div>
              {whatsappMessage && (
                <div className="mt-4 p-3 bg-green-900/50 rounded-lg border border-green-700/50">
                  <h4 className="text-xs font-bold text-green-300 mb-2">معاينة واتساب</h4>
                  <div className="whatsapp-preview-message">
                      {whatsappTitle && <p className="font-bold">{renderWithLinks(whatsappTitle)}</p>}
                      <p className="whitespace-pre-wrap">{renderWithLinks(whatsappMessage)}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="flex justify-between items-center mt-4">
        {channel === 'email' && (
            <button onClick={() => { if (editorRef.current) setIsTestModalOpen(true); }} className="text-sm font-bold text-sky-400 hover:underline">إرسال بريد تجريبي</button>
        )}
        <div/> {/* Spacer */}
        <button onClick={handleSend} className="py-2 px-6 rounded-lg bg-yellow-600 hover:bg-yellow-500 text-white font-bold text-sm flex items-center gap-x-2">
          <PaperAirplaneIcon className="w-5 h-5"/>
          <span>إرسال إلى {recipients.length} مستلم</span>
        </button>
      </footer>
      
      {isTestModalOpen && <TestEmailViewerModal isOpen={isTestModalOpen} onClose={() => setIsTestModalOpen(false)} subject={subject} messageHtml={editorRef.current?.innerHTML || ''} />}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-yellow-500/50 rounded-lg shadow-xl w-full max-w-5xl h-[90vh] flex flex-col">
            <header className="p-4 flex justify-between items-center border-b border-yellow-500/50">
                <h3 className="text-lg font-bold text-yellow-300">سجل الرسائل المرسلة</h3>
                <div className="flex items-center gap-x-4">
                    <div className="relative" ref={exportMenuRef}>
                        <button onClick={() => setIsExportMenuOpen(prev => !prev)} className="flex items-center gap-x-2 bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-3 rounded-lg text-sm">
                            <DownloadIcon className="w-5 h-5"/><span>تصدير</span><ChevronDownIcon className="w-4 h-4"/>
                        </button>
                        {isExportMenuOpen && (
                            <div className="absolute left-0 mt-2 w-48 bg-slate-800 border border-slate-600 rounded-md shadow-lg z-10">
                                <button onClick={handleExcelExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-yellow-500/20 flex items-center gap-x-2"><DownloadIcon className="w-4 h-4"/><span>Excel</span></button>
                                <button onClick={handlePdfExport} className="w-full text-right px-4 py-2 text-sm text-white hover:bg-yellow-500/20 flex items-center gap-x-2"><PrintIcon className="w-4 h-4"/><span>PDF</span></button>
                            </div>
                        )}
                    </div>
                    <button onClick={() => { setIsHistoryModalOpen(false); setViewingCampaignHtml(''); }} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6"/></button>
                </div>
            </header>
            <div className="overflow-y-auto">
              {viewingCampaignHtml ? (
                 <TestEmailViewerModal isOpen={true} onClose={() => setViewingCampaignHtml('')} subject="معاينة من السجل" messageHtml={viewingCampaignHtml} isHistoryView={true} />
              ) : (
                <table className="min-w-full text-sm text-white">
                  <thead className="bg-slate-800"><tr><th className="p-2 text-right">التاريخ</th><th className="p-2 text-right">الموضوع</th><th className="p-2 text-right">الجمهور</th><th className="p-2 text-center">المستلمون</th><th className="p-2 text-center">معاينة</th></tr></thead>
                  <tbody className="divide-y divide-slate-800">{broadcastHistory.map(c => <tr key={c.id} className="hover:bg-slate-800/50">
                    <td className="p-2 whitespace-nowrap">{new Date(c.timestamp).toLocaleString('ar-EG')}</td><td className="p-2">{c.subject}</td><td className="p-2">{c.targetAudience}</td><td className="p-2 text-center">{c.recipients.length}</td><td className="p-2 text-center"><button onClick={() => viewHistoryCampaign(c.messageHtml)} className="p-1 rounded-full hover:bg-sky-500/20"><EyeIcon className="w-5 h-5 text-sky-400"/></button></td>
                  </tr>)}</tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
      {confirmationState.isOpen && <ConfirmationModal isOpen={true} onClose={() => setConfirmationState({ isOpen: false, onConfirm: () => {} })} onConfirm={confirmationState.onConfirm} title={`تأكيد الإرسال إلى ${recipients.length} مستلم`} message="هل أنت متأكد من رغبتك في إرسال هذه الرسالة؟" />}
    </div>
  );
};

export default BroadcastPage;
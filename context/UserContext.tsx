import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
// FIX: Add ConsultationRequest to types import and import utils
import { User, Workshop, DrhopeData, Notification, Expense, Review, BroadcastCampaign, CertificateTemplate, Payment, SubscriptionStatus, Subscription, Product, Order, OrderStatus, Partner, ConsultationRequest, Theme, ThemeColors, CreditTransaction, PendingGift, RecordingStats } from '../types';
import { sendWhatsAppMessage } from '../services/whatsappService';
import { formatArabicDate, formatArabicTime, normalizePhoneNumber } from '../utils';
import { trackEvent } from '../analytics';

const initialWorkshops: Workshop[] = [
    {
        id: 1,
        title: 'ورشة فنون الكتابة الإبداعية',
        instructor: 'دكتورة أمل العتيبي',
        startDate: '2025-10-19',
        startTime: '11:00',
        location: 'أونلاين',
        country: 'المملكة العربية السعودية',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/1234567890',
        isVisible: true,
        price: 350,
        paymentLink: 'https://example.com/payment',
        description: 'ورشة تفاعلية لتطوير مهارات الكتابة الإبداعية واستكشاف عوالم الخيال.',
        topics: ['أساسيات السرد', 'بناء الشخصيات', 'الحبكة القصصية'],
        packages: [
            { id: 1, name: 'الباقة الأساسية', price: 350, features: ['حضور مباشر للورشة', 'تسجيل الورشة لمدة شهر'] },
            { id: 2, name: 'الباقة المميزة', price: 500, discountPrice: 450, features: ['حضور مباشر للورشة', 'تسجيل الورشة لمدة شهر', 'متابعة خاصة مع المدربة'], availability: { endDate: '2025-10-15' } },
        ],
        reviews: [
            { id: 'rev1', workshopId: 1, fullName: 'نورة عبدالله', rating: 5, comment: 'ورشة رائعة ومفيدة جداً!', date: '2025-09-01T10:00:00Z' }
        ],
        certificatesIssued: true,
        trainerPercentage: 70,
        trainerPayments: [],
    },
    {
        id: 2,
        title: 'ورشة الذكاء العاطفي',
        instructor: 'DRHOPE',
        startDate: '2025-11-05',
        startTime: '18:00',
        location: 'حضوري',
        country: 'الإمارات العربية المتحدة',
        city: 'دبي',
        hotelName: 'فندق أرماني',
        hallName: 'قاعة الألماس',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/9876543210',
        isVisible: true,
        description: 'تعلم كيفية فهم وإدارة مشاعرك ومشاعر الآخرين لتحقيق النجاح في الحياة الشخصية والمهنية.',
        topics: ['مفهوم الذكاء العاطفي', 'الوعي الذاتي', 'إدارة العلاقات'],
        packages: [
             { id: 3, name: 'تسجيل مبكر', price: 1200, discountPrice: 1000, features: ['مقعد حضوري', 'شهادة معتمدة'], availability: { endDate: '2025-10-20' } },
             { id: 4, name: 'المقعد العادي', price: 1200, features: ['مقعد حضوري', 'شهادة معتمدة'] }
        ],
        reviews: [],
        certificatesIssued: false,
    },
    {
        id: 3,
        title: 'ورشة أساسيات التصوير الفوتوغرافي (مسجلة)',
        instructor: 'أحمد علي',
        startDate: '2025-01-01',
        startTime: '00:00',
        location: 'مسجلة',
        country: 'عالمي',
        isRecorded: true,
        zoomLink: '',
        isVisible: true,
        price: 250,
        paymentLink: 'https://example.com/payment-photo',
        description: 'تعلم أساسيات التصوير من الصفر، من إعدادات الكاميرا إلى تكوين الصور بشكل احترافي.',
        topics: ['مقدمة للكاميرات', 'التعريض والمثلث', 'قواعد التكوين'],
        recordings: [
            { name: 'الجزء الأول: الأساسيات', url: 'https://player.vimeo.com/video/824804225' },
            { name: 'الجزء الثاني: التطبيق العملي', url: 'https://player.vimeo.com/video/824804225' }
        ],
        notes: [
            { type: 'link', name: 'مذكرة الورشة PDF', value: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' }
        ],
        reviews: [],
        certificatesIssued: true,
    },
    {
        id: 4,
        title: 'التخطيط الاستراتيجي الشخصي لعام 2026',
        instructor: 'DRHOPE',
        startDate: '2025-12-10',
        startTime: '19:00',
        location: 'أونلاين',
        country: 'عالمي',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/1122334455',
        isVisible: true,
        price: 400,
        description: 'خطط لعامك الجديد بوضوح ورؤية. تعلم كيف تضع أهدافاً قابلة للتحقيق وتتابع تقدمك بفعالية.',
        topics: ['تحديد القيم والرؤية', 'بناء الأهداف الذكية (SMART)', 'أدوات متابعة الأداء'],
        certificatesIssued: true,
    },
    {
        id: 5,
        title: 'مؤتمر نوايا السنوي للتمكين',
        instructor: 'نخبة من المدربين',
        startDate: '2026-02-20',
        endDate: '2026-02-21',
        startTime: '09:00',
        endTime: '17:00',
        location: 'أونلاين وحضوري',
        country: 'قطر',
        city: 'الدوحة',
        hotelName: 'مركز قطر الوطني للمؤتمرات',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/2233445566',
        isVisible: true,
        description: 'الحدث السنوي الأكبر لمنصة نوايا، يجمع قادة الفكر والملهمين في يومين من التعلم والتواصل.',
        topics: ['القيادة الحديثة', 'ريادة الأعمال', 'الصحة النفسية', 'التكنولوجيا والابتكار'],
        packages: [
            { id: 5, name: 'حضور أونلاين', price: 750, features: ['وصول كامل لجميع الجلسات عبر البث المباشر', 'تسجيلات المؤتمر لمدة 3 أشهر'], attendanceType: 'أونلاين' },
            { id: 6, name: 'حضور أساسي', price: 1500, features: ['مقعد حضوري في المؤتمر', 'حقيبة المؤتمر', 'شهادة حضور'], attendanceType: 'حضوري' },
            { id: 7, name: 'حضور VIP', price: 2500, discountPrice: 2200, features: ['مقعد في الصفوف الأمامية', 'غداء خاص مع المتحدثين', 'جميع مزايا الحضور الأساسي'], availability: { endDate: '2026-01-15' }, attendanceType: 'حضوري' }
        ],
    },
    {
        id: 6,
        title: 'مقدمة في علم النفس الإيجابي (مسجلة)',
        instructor: 'دكتورة أمل العتيبي',
        startDate: '2025-01-01',
        startTime: '00:00',
        location: 'مسجلة',
        country: 'عالمي',
        isRecorded: true,
        zoomLink: '',
        isVisible: true,
        price: 300,
        description: 'اكتشف علم السعادة والرفاهية. تعلم كيف تطبق مبادئ علم النفس الإيجابي لتحسين جودة حياتك.',
        topics: ['مفهوم السعادة والرفاهية', 'نقاط القوة الشخصية', 'العلاقات الإيجابية', 'الامتنان واليقظة الذهنية'],
        recordings: [
            { name: 'المحاضرة الأولى: ما هو علم النفس الإيجابي؟', url: 'https://player.vimeo.com/video/824804225', accessStartDate: '2025-01-01', accessEndDate: '2099-01-01' },
            { name: 'المحاضرة الثانية: تطبيق الامتنان', url: 'https://player.vimeo.com/video/824804225', accessStartDate: '2025-01-01', accessEndDate: '2099-01-01' },
        ],
    },
    {
        id: 7,
        title: 'قيادة الفرق عالية الأداء',
        instructor: 'أ. خالد العامري',
        startDate: '2026-03-15',
        startTime: '10:00',
        endTime: '16:00',
        location: 'حضوري',
        country: 'المملكة العربية السعودية',
        city: 'الرياض',
        hotelName: 'فندق الفيصلية',
        isRecorded: false,
        zoomLink: '',
        isVisible: true,
        description: 'ورشة عمل للمدراء وقادة الفرق لتطوير المهارات اللازمة لبناء وقيادة فرق عمل منتجة وملهمة.',
        topics: ['أساليب القيادة الفعالة', 'تحفيز الفريق', 'إدارة النزاعات', 'تقييم الأداء'],
        packages: [
            { id: 8, name: 'مقعد عادي', price: 1800, features: ['حضور الورشة', 'مواد تدريبية', 'شهادة'] },
        ],
    },
    {
        id: 8,
        title: 'فن الإلقاء والتحدث أمام الجمهور',
        instructor: 'DRHOPE',
        startDate: '2026-04-05',
        startTime: '17:00',
        location: 'أونلاين',
        country: 'عالمي',
        application: 'Zoom',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/3344556677',
        isVisible: true,
        price: 550,
        description: 'تغلب على خوفك من التحدث أمام الجمهور وتعلم كيف تقدم عروضاً مؤثرة وجذابة بثقة واحترافية.',
        topics: ['لغة الجسد', 'نبرة الصوت', 'هيكلة الخطاب', 'التعامل مع الأسئلة'],
    },
    {
        id: 9,
        title: 'التسويق الرقمي عبر وسائل التواصل الاجتماعي (مسجلة)',
        instructor: 'خبيرة التسويق سارة',
        startDate: '2025-02-01',
        startTime: '00:00',
        location: 'مسجلة',
        country: 'عالمي',
        isRecorded: true,
        zoomLink: '',
        isVisible: true,
        price: 450,
        description: 'دورة شاملة تعلمك كيفية بناء استراتيجية تسويق ناجحة عبر منصات التواصل الاجتماعي المختلفة.',
        topics: ['التسويق عبر انستجرام', 'إعلانات فيسبوك', 'التسويق بالمحتوى', 'تحليل البيانات'],
        recordings: [
            { name: 'الوحدة الأولى: بناء الاستراتيجية', url: 'https://player.vimeo.com/video/824804225' },
            { name: 'الوحدة الثانية: الإعلانات المدفوعة', url: 'https://player.vimeo.com/video/824804225' },
        ],
        notes: [
            { type: 'link', name: 'خطة عمل للتسويق الرقمي', value: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' }
        ],
    },
    {
        id: 10,
        title: 'كيف تبدأ مشروعك الخاص؟',
        instructor: 'DRHOPE',
        startDate: '2026-05-22',
        startTime: '10:00',
        location: 'أونلاين وحضوري',
        country: 'المملكة العربية السعودية',
        city: 'جدة',
        hotelName: 'فندق هيلتون جدة',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/4455667788',
        isVisible: true,
        description: 'خطوتك الأولى نحو عالم ريادة الأعمال. تعلم كل شيء من الفكرة إلى التنفيذ وإطلاق مشروعك.',
        topics: ['دراسة الجدوى', 'نموذج العمل التجاري', 'التسويق والمبيعات', 'الجوانب القانونية'],
        packages: [
            { id: 9, name: 'حضور أونلاين', price: 900, features: ['وصول للبث المباشر', 'تسجيلات الورشة'], attendanceType: 'أونلاين' },
            { id: 10, name: 'حضور شخصي', price: 2200, features: ['مقعد في القاعة', 'تواصل مباشر مع المدربة', 'شهادة حضور'], attendanceType: 'حضوري' }
        ],
    },
    {
        id: 11,
        title: 'ورشة اليوغا والتأمل للمبتدئين',
        instructor: 'نورة اليوسف',
        startDate: '2026-01-18',
        startTime: '09:00',
        location: 'حضوري',
        country: 'البحرين',
        city: 'المنامة',
        hotelName: 'منتجع وسبا ريتز كارلتون',
        isRecorded: false,
        zoomLink: '',
        isVisible: true,
        description: 'انضمي إلينا في يوم من الاسترخاء والهدوء لتعلم أساسيات اليوغا وتقنيات التأمل لتحسين صحتك النفسية والجسدية.',
        topics: ['وضعيات اليوغا الأساسية', 'تقنيات التنفس', 'التأمل الموجه', 'اليقظة الذهنية'],
        packages: [
            { id: 11, name: 'تسجيل فردي', price: 600, features: ['حضور كامل لليوم التدريبي', 'وجبة صحية'] }
        ],
    },
    {
        id: 12,
        title: 'كود استقبال 2026',
        instructor: 'الدكتورة أمل بنت فلاح العتيبي',
        startDate: '2025-12-27',
        startTime: '19:00',
        location: 'أونلاين',
        country: 'عالمي',
        application: 'Zoom',
        isRecorded: false,
        zoomLink: 'https://zoom.us/j/5566778899',
        isVisible: true,
        price: 1100,
        description: 'استعدي لاستقبال عام 2026 بطاقة إيجابية ورؤية واضحة. ورشة عمل تفاعلية تساعدك على وضع أهدافك وتحقيقها.',
        topics: ['تحديد النوايا لعام 2026', 'تقنيات الجذب والتجلي', 'بناء خطة عمل شخصية'],
        certificatesIssued: true,
        reviews: [],
    }
];

const initialUsers: User[] = [
    {
        id: 1,
        fullName: 'فاطمة محمد',
        email: 'fatima@example.com',
        phone: '+971501234567',
        notifications: [],
        subscriptions: [
            { id: 'sub1', workshopId: 1, activationDate: '2025-09-15', expiryDate: '2099-10-15', pricePaid: 350, packageId: 1, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' },
            { id: 'sub2', workshopId: 3, activationDate: '2025-09-10', expiryDate: '2025-12-10', pricePaid: 250, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'BANK'},
        ],
        orders: [],
        internalCredit: 0,
        creditTransactions: [],
        hasPasskey: true,
    },
    {
        id: 2,
        fullName: 'مريم أحمد',
        email: 'maryam@example.com',
        phone: '+966559876543',
        notifications: [],
        subscriptions: [
            { id: 'sub3', workshopId: 1, activationDate: '2025-09-18', expiryDate: '2099-10-18', pricePaid: 450, packageId: 2, status: SubscriptionStatus.PENDING, isApproved: false, paymentMethod: 'BANK' }
        ],
        orders: [],
        internalCredit: 100,
        creditTransactions: [
            { id: 'tx-initial', date: '2025-09-01T10:00:00Z', type: 'addition', amount: 100, description: 'رصيد افتتاحي' }
        ],
    },
    // --- START: 20 NEW USERS ---
    {
        id: 101, fullName: 'علياء حسن', email: 'user101@example.com', phone: '+971521112221', notifications: [], orders: [],
        subscriptions: [{ id: 'sub101', workshopId: 1, packageId: 1, activationDate: '2025-09-20', expiryDate: '2099-01-01', pricePaid: 350, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 102, fullName: 'سالم مبارك', email: 'user102@example.com', phone: '+96599887761', notifications: [], orders: [],
        subscriptions: [{ id: 'sub102', workshopId: 2, packageId: 3, activationDate: '2025-09-21', expiryDate: '2099-01-01', pricePaid: 1000, status: SubscriptionStatus.PENDING, isApproved: false, paymentMethod: 'BANK' }]
    },
    {
        id: 103, fullName: 'خديجة إبراهيم', email: 'user103@example.com', phone: '+97433445561', notifications: [], orders: [],
        subscriptions: [{ id: 'sub103', workshopId: 3, activationDate: '2025-09-22', expiryDate: '2099-01-01', pricePaid: 250, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 104, fullName: 'يوسف خالد', email: 'user104@example.com', phone: '+966501234514', notifications: [], orders: [], internalCredit: 500,
        subscriptions: [{ id: 'sub104', workshopId: 4, activationDate: '2025-09-23', expiryDate: '2099-01-01', pricePaid: 400, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'CREDIT', creditApplied: 400 }]
    },
    {
        id: 105, fullName: 'فاطمة الزهراء', email: 'user105@example.com', phone: '+201098765431', notifications: [], orders: [],
        subscriptions: [{ id: 'sub105', workshopId: 5, packageId: 5, attendanceType: 'أونلاين', activationDate: '2025-09-24', expiryDate: '2099-01-01', pricePaid: 750, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 106, fullName: 'عبدالرحمن سعيد', email: 'user106@example.com', phone: '+96895554431', notifications: [], orders: [],
        subscriptions: [{ id: 'sub106', workshopId: 5, packageId: 6, attendanceType: 'حضوري', activationDate: '2025-09-25', expiryDate: '2099-01-01', pricePaid: 1500, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'BANK' }]
    },
    {
        id: 107, fullName: 'زينب منصور', email: 'user107@example.com', phone: '+97336667781', notifications: [], orders: [],
        subscriptions: [{ id: 'sub107', workshopId: 6, activationDate: '2025-09-26', expiryDate: '2099-01-01', pricePaid: 300, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'GIFT', isGift: true, gifterName: 'فاطمة محمد' }]
    },
    {
        id: 108, fullName: 'عمر الفاروق', email: 'user108@example.com', phone: '+971561239871', notifications: [], orders: [],
        subscriptions: [{ id: 'sub108', workshopId: 7, packageId: 8, activationDate: '2025-09-27', expiryDate: '2099-01-01', pricePaid: 1800, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 109, fullName: 'حصة القاسمي', email: 'user109@example.com', phone: '+971508889901', notifications: [], orders: [],
        subscriptions: [{ id: 'sub109', workshopId: 8, activationDate: '2025-09-28', expiryDate: '2099-01-01', pricePaid: 550, status: SubscriptionStatus.PENDING, isApproved: false, paymentMethod: 'BANK' }]
    },
    {
        id: 110, fullName: 'محمد عبدالله', email: 'user110@example.com', phone: '+966551112231', notifications: [], orders: [],
        subscriptions: [{ id: 'sub110', workshopId: 9, activationDate: '2025-09-29', expiryDate: '2099-01-01', pricePaid: 450, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 111, fullName: 'أحمد المنصوري', email: 'user111@example.com', phone: '+971501122331', notifications: [], orders: [],
        subscriptions: [{ id: 'sub111', workshopId: 10, packageId: 9, attendanceType: 'أونلاين', activationDate: '2025-09-30', expiryDate: '2099-01-01', pricePaid: 900, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'CREDIT', creditApplied: 900 }]
    },
    {
        id: 112, fullName: 'ميثاء الشامسي', email: 'user112@example.com', phone: '+971503322111', notifications: [], orders: [],
        subscriptions: [{ id: 'sub112', workshopId: 10, packageId: 10, attendanceType: 'حضوري', activationDate: '2025-10-01', expiryDate: '2099-01-01', pricePaid: 2200, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 113, fullName: 'جاسم محمد', email: 'user113@example.com', phone: '+971556677881', notifications: [], orders: [],
        subscriptions: [{ id: 'sub113', workshopId: 11, packageId: 11, activationDate: '2025-10-02', expiryDate: '2099-01-01', pricePaid: 600, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'BANK' }]
    },
    {
        id: 114, fullName: 'ريم عبدالله', email: 'user114@example.com', phone: '+966567890121', notifications: [], orders: [],
        subscriptions: [{ id: 'sub114', workshopId: 1, packageId: 2, activationDate: '2025-10-03', expiryDate: '2099-01-01', pricePaid: 450, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 115, fullName: 'سعود الفيصل', email: 'user115@example.com', phone: '+966543210981', notifications: [], orders: [],
        subscriptions: [{ id: 'sub115', workshopId: 2, packageId: 4, activationDate: '2025-10-04', expiryDate: '2099-01-01', pricePaid: 1200, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 116, fullName: 'لطيفة حمد', email: 'user116@example.com', phone: '+97455556671', notifications: [], orders: [],
        subscriptions: [{ id: 'sub116', workshopId: 3, activationDate: '2025-10-05', expiryDate: '2099-01-01', pricePaid: 250, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'BANK' }]
    },
    {
        id: 117, fullName: 'حمدان راشد', email: 'user117@example.com', phone: '+971501231231', notifications: [], orders: [],
        subscriptions: [{ id: 'sub117', workshopId: 4, activationDate: '2025-10-06', expiryDate: '2099-01-01', pricePaid: 400, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'LINK' }]
    },
    {
        id: 118, fullName: 'شيخة بنت محمد', email: 'user118@example.com', phone: '+971509879871', notifications: [], orders: [],
        subscriptions: [{ id: 'sub118', workshopId: 5, packageId: 7, attendanceType: 'حضوري', activationDate: '2025-10-07', expiryDate: '2099-01-01', pricePaid: 2200, status: SubscriptionStatus.PENDING, isApproved: false, paymentMethod: 'BANK' }]
    },
    {
        id: 119, fullName: 'ناصر خليفة', email: 'user119@example.com', phone: '+971507657651', notifications: [], orders: [],
        subscriptions: [{ id: 'sub119', workshopId: 6, activationDate: '2025-10-08', expiryDate: '2099-01-01', pricePaid: 300, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'CREDIT', creditApplied: 300 }]
    },
    {
        id: 120, fullName: 'مريم العامري', email: 'user120@example.com', phone: '+971501119991', notifications: [], orders: [],
        subscriptions: [{ id: 'sub120', workshopId: 8, activationDate: '2025-10-09', expiryDate: '2099-01-01', pricePaid: 550, status: SubscriptionStatus.ACTIVE, isApproved: true, paymentMethod: 'GIFT', isGift: true, gifterName: 'علياء حسن' }]
    }
    // --- END: 20 NEW USERS ---
];

const initialDrhopeData: Omit<DrhopeData, 'theme'> & { themes: Theme[], activeThemeId: string } = {
    videos: [{id: 'vid1', title: 'فيديو تعريفي', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ'}],
    photos: ['https://picsum.photos/400/400?random=1', 'https://picsum.photos/400/400?random=2'],
    instagramLinks: [{id: 'insta1', title: 'بث مباشر #1', url: 'https://instagram.com'}],
    socialMediaLinks: { instagram: 'https://instagram.com', twitter: 'https://twitter.com', snapchat: 'https://snapchat.com', tiktok: 'https://tiktok.com', facebook: 'https://facebook.com' },
    whatsappNumber: '+966501234567',
    backgroundMusicUrl: '',
    backgroundMusicName: '',
    introText: 'يُحِبُّهُمْ وَيُحِبُّهُونَهُۥٓ',
    logoUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ibG9nby1ncmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNlYzQ4OTk7IiAvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM1YjIxYjY7IiAvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNDgiIGZpbGw9Im5vbmUiIHN0cm9rZT0idXJsKCNsb2dvLWdyYWRpZW50KSIgc3Ryb2tlLXdpZHRoPSI0Ii8+CiAgPHRleHQgeD0iNTAiIHk9IjUwIiBmb250LWZhbWlseT0iJ05vdG8gU2FucyBBcmFiaWMnLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjUwIiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj7jg4E8L3RleHQ+Cjwvc3ZnPg==',
    cvUrl: '',
    headerLinks: { drhope: 'دكتور هوب', reviews: 'آراء المشتركات', profile: 'ملفي الشخصي' },
    accountHolderName: 'مؤسسة نوايا للفعاليات',
    bankName: 'بنك الراجحي',
    ibanNumber: 'SA00 0000 0000 0000 0000 0000',
    accountNumber: '1234567890123',
    swiftCode: '',
    companyAddress: '123 Business Bay, Dubai, UAE',
    companyPhone: '+971 4 123 4567',
    taxRegistrationNumber: '100000000000003',
    liveWorkshopRefundPolicy: 'يحق للمشتركة الإنسحاب وإسترجاع المبلغ كامل قبل بدايه الورشة بأسبوع ( ٧ ايام )\nقبل بدء الورشة بسبعة ايام نعتذر لا يمكننا إسترجاع المبلغ\nيتم إسترجاع المبلغ في خلال سبعة ايام عمل',
    recordedWorkshopTerms: 'يتم تفعيل الورشة بعد التحويل وارسال صورة من التحويل على الواتساب\nالدخول بحسابك المسجل على صفحة دوراتك بالموقع - بداخلها تجد الورشة',
    paymentSettings: {
        cardPaymentsEnabled: true,
        bankTransfersEnabled: true,
    },
    themes: [
        { 
            id: 'theme-classic-violet-pink', 
            name: 'السمة الأصلية (بنفسجي ووردي)', 
            colors: {
                background: { from: '#37136f', to: '#8c1d5c', balance: 50 },
                button: { from: '#5b21b6', to: '#ec4899', balance: 50 },
                card: { from: '#2a204b', to: '#3b1f32', balance: 50 },
                text: { primary: '#e2e8f0', accent: '#ec4899' },
                glow: { color: '#ec4899', intensity: 50 },
            }
        },
        { 
            id: 'theme-sophisticated', 
            name: 'السمة الراقية', 
            colors: {
                background: { from: '#1e1b4b', to: '#0f172a', balance: 50 },
                button: { from: '#5b21b6', to: '#d946ef', balance: 50 },
                card: { from: '#1e293b', to: '#0f172a', balance: 50 },
                text: { primary: '#e2e8f0', accent: '#d946ef' },
                glow: { color: '#d946ef', intensity: 50 },
            }
        },
        { 
            id: 'theme-original', 
            name: 'السمة الحيوية', 
            colors: {
                background: { from: '#1e1b4b', to: '#0f172a', balance: 50 },
                button: { from: '#d946ef', to: '#f472b6', balance: 50 },
                card: { from: '#1e293b', to: '#0f172a', balance: 50 },
                text: { primary: '#e2e8f0', accent: '#f472b6' },
                glow: { color: '#f472b6', intensity: 50 },
            }
        },
        { 
            id: 'theme-nawaem', 
            name: 'نواعم', 
            colors: {
                background: { from: '#1e3a8a', to: '#831843', balance: 50 },
                button: { from: '#db2777', to: '#f472b6', balance: 50 },
                card: { from: '#312e81', to: '#4c1d95', balance: 50 },
                text: { primary: '#f1f5f9', accent: '#f9a8d4' },
                glow: { color: '#f9a8d4', intensity: 50 },
            }
        },
        { 
            id: 'theme-nawaya', 
            name: 'نوايا', 
            colors: {
                background: { from: '#1e1b4b', to: '#0f172a', balance: 50 },
                button: { from: '#5b21b6', to: '#d946ef', balance: 50 },
                card: { from: '#1e293b', to: '#0f172a', balance: 50 },
                text: { primary: '#e2e8f0', accent: '#d946ef' },
                glow: { color: '#d946ef', intensity: 50 },
            }
        },
        {
            id: 'theme-whisper-of-dawn',
            name: 'همس الفجر',
            colors: {
                background: { from: '#F8F7FF', to: '#FDEFEF', balance: 50 },
                button: { from: '#E6A4B4', to: '#C084FC', balance: 50 },
                card: { from: '#FFFFFF', to: '#FFFFFF', balance: 50 },
                text: { primary: '#473C33', accent: '#E6A4B4' },
                glow: { color: '#E6A4B4', intensity: 50 },
            }
        },
        { 
            id: 'theme-royal-evening', 
            name: 'أمسية ملكية', 
            colors: {
                background: { from: '#2C2A4A', to: '#4F3A65', balance: 50 },
                button: { from: '#B76E79', to: '#F8C4B4', balance: 50 },
                card: { from: 'rgba(44, 42, 74, 0.6)', to: 'rgba(60, 56, 95, 0.5)', balance: 50 },
                text: { primary: '#F5F5F5', accent: '#F8C4B4' },
                glow: { color: '#F8C4B4', intensity: 50 },
            }
        }
    ],
    activeThemeId: 'theme-classic-violet-pink',
    consultationSettings: {
        defaultDurationMinutes: 50,
        defaultFee: 450,
        consultationsEnabled: true,
    },
};

const initialExpenses: Expense[] = [
    { id: 'exp1', date: '2025-10-01T10:00:00Z', title: 'إعلان فيسبوك لورشة الكتابة', workshopId: 1, supplier: 'Facebook Ads', amount: 500, includesVat: true },
    { id: 'exp2', date: '2025-09-25T10:00:00Z', title: 'اشتراك زووم', supplier: 'Zoom', amount: 150, includesVat: false },
];

const initialBroadcastHistory: BroadcastCampaign[] = [];

const initialProducts: Product[] = [
    { id: 101, name: 'دفتر يوميات نوايا', price: 75, imageUrl: 'https://picsum.photos/id/101/400/400' },
    { id: 102, name: 'مخطط سنوي 2025', price: 120, imageUrl: 'https://picsum.photos/id/102/400/400' },
    { id: 103, name: 'كتاب "تحدث بثقة"', price: 85, imageUrl: 'https://picsum.photos/id/103/400/400' },
];

const initialPartners: Partner[] = [
    { id: 'partner1', name: 'شريك النجاح الأول', logo: 'https://picsum.photos/id/201/200/200', description: 'نبذة مفصلة عن شريك النجاح الأول وما يقدمه من خدمات مميزة.', websiteUrl: 'https://example.com', instagramUrl: 'https://instagram.com' },
    { id: 'partner2', name: 'الشريك الثاني', logo: 'https://picsum.photos/id/202/200/200', description: 'تفاصيل حول الشريك الثاني ودوره في دعم المنصة.', websiteUrl: 'https://example.com' },
];

interface RegistrationAvailability {
  emailUser?: User;
  phoneUser?: User;
}

// Define the shape of the context
interface UserContextType {
    currentUser: User | null;
    users: User[];
    workshops: Workshop[];
    products: Product[];
    partners: Partner[];
    pendingGifts: PendingGift[];
    addPendingGift: (giftData: Omit<PendingGift, 'id' | 'createdAt'>) => PendingGift;
    claimGift: (giftId: string, claimingUserId: number) => { success: boolean; message?: string };
    deletePendingGift: (giftId: string) => void;
    restorePendingGift: (giftId: string) => void;
    permanentlyDeletePendingGift: (giftId: string) => void;
    addPartner: (partner: Omit<Partner, 'id'>) => void;
    updatePartner: (partner: Partner) => void;
    deletePartner: (partnerId: string) => void;
    addProduct: (product: Omit<Product, 'id'>) => void;
    updateProduct: (product: Product) => void;
    deleteProduct: (productId: number) => void;
    restoreProduct: (productId: number) => void;
    permanentlyDeleteProduct: (productId: number) => void;
    drhopeData: DrhopeData;
    activeTheme: ThemeColors;
    notifications: Notification[];
    expenses: Expense[];
    broadcastHistory: BroadcastCampaign[];
    globalCertificateTemplate: CertificateTemplate | null;
    emailPreview: { title: string; subject: string; messageHtml: string } | null;
    login: (email: string, phone: string) => { user?: User; error?: string };
    logout: () => void;
    register: (fullName: string, email: string, phone: string) => User;
    checkRegistrationAvailability: (email: string, phone: string) => RegistrationAvailability;
    findUserByCredential: (type: 'email' | 'phone', value: string) => User | null;
    addUser: (fullName: string, email: string, phone: string) => User;
    updateUser: (userId: number, updates: Partial<Pick<User, 'fullName' | 'email' | 'phone'>>) => void;
    deleteUser: (userId: number) => void;
    restoreUser: (userId: number) => void;
    permanentlyDeleteUser: (userId: number) => void;
    addWorkshop: (workshop: Omit<Workshop, 'id'>) => void;
    updateWorkshop: (workshop: Workshop) => void;
    deleteWorkshop: (workshopId: number) => void;
    restoreWorkshop: (workshopId: number) => void;
    permanentlyDeleteWorkshop: (workshopId: number) => void;
    addSubscription: (userId: number, subscriptionData: Partial<Subscription>, isApproved: boolean, sendWhatsApp: boolean, creditToApply?: number) => void;
    updateSubscription: (userId: number, subscriptionId: string, updates: Partial<Subscription>) => void;
    deleteSubscription: (userId: number, subscriptionId: string) => void;
    restoreSubscription: (userId: number, subscriptionId: string) => void;
    permanentlyDeleteSubscription: (userId: number, subscriptionId: string) => void;
    transferSubscription: (userId: number, fromSubId: string, toWorkshopId: number, notes: string) => void;
    reactivateSubscription: (userId: number, subscriptionId: string) => void;
    enrollWithPendingApproval: (workshopId: number, packageId: number | undefined, paymentMethod: 'BANK' | 'LINK', attendanceType?: 'أونلاين' | 'حضوري') => void;
    placeOrder: (userId: number, order: Omit<Order, 'id' | 'userId' | 'status' | 'orderDate'>, initialStatus?: OrderStatus) => Order;
    confirmOrder: (userId: number, orderId: string) => void;
    updateDrhopeData: (updates: Partial<DrhopeData>) => void;
    addNotificationForMultipleUsers: (userIds: number[], message: string, workshopId?: number, whatsappMessage?: string) => void;
    markNotificationsAsRead: () => void;
    addExpense: (expense: Omit<Expense, 'id' | 'date'>) => void;
    updateExpense: (expense: Expense) => void;
    deleteExpense: (expenseId: string) => void;
    restoreExpense: (expenseId: string) => void;
    permanentlyDeleteExpense: (expenseId: string) => void;
    addReview: (workshopId: number, review: { fullName: string; rating: number; comment: string }) => void;
    deleteReview: (workshopId: number, reviewId: string) => void;
    restoreReview: (workshopId: number, reviewId: string) => void;
    permanentlyDeleteReview: (workshopId: number, reviewId: string) => void;
    addBroadcastToHistory: (campaign: Omit<BroadcastCampaign, 'id' | 'timestamp'>) => void;
    previewEmail: (title: string, subject: string, messageHtml: string) => void;
    clearEmailPreview: () => void;
    updateGlobalCertificateTemplate: (template: CertificateTemplate) => void;
    convertToInternalCredit: (userId: number, subscriptionId: string) => void;
    deleteCreditTransaction: (userId: number, transactionId: string) => void;
    restoreCreditTransaction: (userId: number, transactionId: string) => void;
    permanentlyDeleteCreditTransaction: (userId: number, transactionId: string) => void;
    consultationRequests: ConsultationRequest[];
    addConsultationRequest: (userId: number, subject: string) => void;
    updateConsultationRequest: (requestId: string, updates: Partial<Omit<ConsultationRequest, 'id' | 'userId' | 'requestedAt'>>) => void;
    logRecordingView: (userId: number, workshopId: number, recordingUrl: string) => void;
    markAttendance: (userId: number, workshopId: number) => void;
    resetPasskey: (userId: number) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        const stored = localStorage.getItem('currentUser');
        return stored ? JSON.parse(stored) : null;
    });
    const [users, setUsers] = useState<User[]>(() => {
        const stored = localStorage.getItem('users');
        return stored ? JSON.parse(stored) : initialUsers;
    });
    const [workshops, setWorkshops] = useState<Workshop[]>(() => {
        const stored = localStorage.getItem('workshops');
        return stored ? JSON.parse(stored) : initialWorkshops;
    });
    const [products, setProducts] = useState<Product[]>(() => {
        const stored = localStorage.getItem('products');
        return stored ? JSON.parse(stored) : initialProducts;
    });
    const [partners, setPartners] = useState<Partner[]>(() => {
        const stored = localStorage.getItem('partners');
        return stored ? JSON.parse(stored) : initialPartners;
    });
    const [pendingGifts, setPendingGifts] = useState<PendingGift[]>(() => {
        const stored = localStorage.getItem('pendingGifts');
        return stored ? JSON.parse(stored) : [];
    });
    const [drhopeData, setDrhopeData] = useState<DrhopeData>(() => {
        const stored = localStorage.getItem('drhopeData');
        return stored ? JSON.parse(stored) : (initialDrhopeData as DrhopeData);
    });
    const [expenses, setExpenses] = useState<Expense[]>(() => {
        const stored = localStorage.getItem('expenses');
        return stored ? JSON.parse(stored) : initialExpenses;
    });
    const [broadcastHistory, setBroadcastHistory] = useState<BroadcastCampaign[]>(() => {
        const stored = localStorage.getItem('broadcastHistory');
        return stored ? JSON.parse(stored) : initialBroadcastHistory;
    });
    const [globalCertificateTemplate, setGlobalCertificateTemplate] = useState<CertificateTemplate | null>(() => {
        const stored = localStorage.getItem('globalCertificateTemplate');
        return stored ? JSON.parse(stored) : null;
    });
    const [emailPreview, setEmailPreview] = useState<{ title: string; subject: string; messageHtml: string } | null>(null);

    const [consultationRequests, setConsultationRequests] = useState<ConsultationRequest[]>(() => {
        const stored = localStorage.getItem('consultationRequests');
        return stored ? JSON.parse(stored) : [];
    });

    useEffect(() => { localStorage.setItem('currentUser', JSON.stringify(currentUser)); }, [currentUser]);
    useEffect(() => { localStorage.setItem('users', JSON.stringify(users)); }, [users]);
    useEffect(() => { localStorage.setItem('workshops', JSON.stringify(workshops)); }, [workshops]);
    useEffect(() => { localStorage.setItem('products', JSON.stringify(products)); }, [products]);
    useEffect(() => { localStorage.setItem('partners', JSON.stringify(partners)); }, [partners]);
    useEffect(() => { localStorage.setItem('pendingGifts', JSON.stringify(pendingGifts)); }, [pendingGifts]);
    useEffect(() => { localStorage.setItem('drhopeData', JSON.stringify(drhopeData)); }, [drhopeData]);
    useEffect(() => { localStorage.setItem('expenses', JSON.stringify(expenses)); }, [expenses]);
    useEffect(() => { localStorage.setItem('broadcastHistory', JSON.stringify(broadcastHistory)); }, [broadcastHistory]);
    useEffect(() => { localStorage.setItem('globalCertificateTemplate', JSON.stringify(globalCertificateTemplate)); }, [globalCertificateTemplate]);
    
    useEffect(() => { localStorage.setItem('consultationRequests', JSON.stringify(consultationRequests)); }, [consultationRequests]);

    useEffect(() => {
        if (currentUser) {
            const updatedCurrentUser = users.find(u => u.id === currentUser.id);
            if (updatedCurrentUser && JSON.stringify(updatedCurrentUser) !== JSON.stringify(currentUser)) {
                setCurrentUser(updatedCurrentUser);
            } else if (!updatedCurrentUser) {
                setCurrentUser(null);
            }
        }
    }, [users, currentUser]);


    const notifications = useMemo(() => currentUser?.notifications || [], [currentUser]);

    const activeTheme = useMemo(() => {
        const themes = drhopeData.themes || [];
        const activeId = drhopeData.activeThemeId;
        const defaultTheme: ThemeColors = {
            background: { from: '#1e1b4b', to: '#0f172a', balance: 50 },
            button: { from: '#5b21b6', to: '#d946ef', balance: 50 },
            card: { from: '#1e293b', to: '#0f172a', balance: 50 },
            text: { primary: '#e2e8f0', accent: '#d946ef' },
            glow: { color: '#d946ef', intensity: 50 },
        };
    
        if (themes.length === 0) {
            return defaultTheme;
        }
    
        const foundTheme = themes.find(t => t.id === activeId);
        return foundTheme ? foundTheme.colors : (themes[0]?.colors || defaultTheme);
    }, [drhopeData.themes, drhopeData.activeThemeId]);
    
    // Wrapped addSubscription to be accessible within the context definition
    const addSubscription = (userId: number, subData: Partial<Subscription>, isApproved: boolean, sendWhatsApp: boolean, creditToApply = 0) => {
        const workshop = workshops.find(w => w.id === subData.workshopId);
        if (!workshop) return;
        const activationDate = new Date();
        let expiryDate = new Date();

        if (workshop.isRecorded) {
            expiryDate.setFullYear(2099); // Access is now controlled by dates on the recording object, not subscription expiry.
        } else {
            expiryDate.setFullYear(2099);
        }

        const newSubscription: Subscription = {
            id: `sub-${Date.now()}`,
            workshopId: subData.workshopId as number,
            status: SubscriptionStatus.ACTIVE,
            isApproved,
            activationDate: activationDate.toISOString().split('T')[0],
            expiryDate: expiryDate.toISOString().split('T')[0],
            creditApplied: creditToApply > 0 ? creditToApply : undefined,
            ...subData,
        };

        setUsers(prevUsers => prevUsers.map(user => {
            if (user.id === userId) {
                const updatedCredit = (user.internalCredit || 0) - creditToApply;
                const creditTransactions = [...(user.creditTransactions || [])];
    
                if (creditToApply > 0) {
                    const newTransaction: CreditTransaction = {
                        id: `tx-${Date.now()}`,
                        date: new Date().toISOString(),
                        type: 'subtraction',
                        amount: creditToApply,
                        description: `استخدام رصيد في ورشة: "${workshop.title}"`,
                    };
                    creditTransactions.push(newTransaction);
                }

                const updatedUser = { 
                    ...user, 
                    internalCredit: updatedCredit > 0 ? updatedCredit : 0,
                    subscriptions: [...user.subscriptions, newSubscription],
                    creditTransactions,
                };

                if(sendWhatsApp){
                     const newNotification: Notification = {
                        id: `notif-${Date.now()}`,
                        message: `تم تأكيد اشتراكك في ورشة "${workshop.title}".`,
                        timestamp: new Date().toISOString(),
                        read: false,
                        workshopId: workshop.id,
                    };
                    
                    let message = `✅ أهلاً بكِ ${user.fullName.split(' ')[0]}،\nتم تأكيد وتفعيل اشتراكك في ورشة:\n*${workshop.title}*\nيمكنك الآن الوصول إلى جميع مزايا الورشة من خلال ملفك الشخصي على الموقع.\nنتمنى لكِ رحلة تعليمية ممتعة!`;
                    if (newSubscription.isGift && newSubscription.gifterName) {
                        message = `🎁🎉 هدية خاصة لكِ ${user.fullName.split(' ')[0]}! 🎉🎁\n\nلقد أهداكِ *${newSubscription.gifterName}* اشتراكاً في ورشة:\n*${workshop.title}*\n\n${newSubscription.giftMessage ? `رسالة من المرسل:\n"${newSubscription.giftMessage}"\n\n` : ''}تم تفعيل الاشتراك ويمكنك الوصول للورشة من ملفك الشخصي على المنصة.\nنتمنى لكِ تجربة ممتعة!`;
                    }

                    if(newSubscription.isApproved){
                      updatedUser.notifications = [newNotification, ...user.notifications];
                      // sendWhatsAppMessage(user.phone, message);
                    }
                }
                return updatedUser;
            }
            return user;
        }));
    };

    const recalculateCredit = (transactions: CreditTransaction[]): number => {
        return transactions.reduce((balance, t) => {
            if (t.isDeleted) return balance;
            return balance + (t.type === 'addition' ? t.amount : -t.amount);
        }, 0);
    };

    const value: UserContextType = useMemo(() => ({
        currentUser,
        users,
        workshops,
        products,
        partners,
        pendingGifts,
        drhopeData,
        activeTheme,
        notifications,
        expenses,
        broadcastHistory,
        globalCertificateTemplate,
        emailPreview,
        consultationRequests,
        findUserByCredential: (type, value) => {
            if (!value) return null;
            if (type === 'email') {
                const lowercasedEmail = value.toLowerCase();
                return users.find(u => u.email.toLowerCase() === lowercasedEmail && !u.isDeleted) || null;
            } else { // phone
                const normalizedPhone = normalizePhoneNumber(value);
                return users.find(u => normalizePhoneNumber(u.phone) === normalizedPhone && !u.isDeleted) || null;
            }
        },
        logRecordingView: (userId, workshopId, recordingUrl) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const newSubscriptions = user.subscriptions.map(sub => {
                        if (sub.workshopId === workshopId) {
                            const currentStats = sub.recordingStats?.[recordingUrl];
                            const now = new Date().toISOString();
                            
                            const newStats: RecordingStats = {
                                progress: currentStats?.progress || 0,
                                lastTimestamp: currentStats?.lastTimestamp || 0,
                                playCount: (currentStats?.playCount || 0) + 1,
                                firstWatched: currentStats?.firstWatched || now,
                                lastWatched: now,
                            };

                            return {
                                ...sub,
                                recordingStats: {
                                    ...(sub.recordingStats || {}),
                                    [recordingUrl]: newStats,
                                }
                            };
                        }
                        return sub;
                    });
                    return { ...user, subscriptions: newSubscriptions };
                }
                return user;
            }));
        },
        markAttendance: (userId: number, workshopId: number) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const newSubscriptions = user.subscriptions.map(sub => {
                        if (sub.workshopId === workshopId) {
                            return { ...sub, attended: true };
                        }
                        return sub;
                    });
                    return { ...user, subscriptions: newSubscriptions };
                }
                return user;
            }));
        },
        resetPasskey: (userId: number) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const updatedUser = { ...user };
                    delete updatedUser.hasPasskey;
                    return updatedUser;
                }
                return user;
            }));
        },
        addPendingGift: (giftData) => {
            const newGift: PendingGift = {
                ...giftData,
                id: `gift-${Date.now()}`,
                createdAt: new Date().toISOString(),
            };
            setPendingGifts(prev => [newGift, ...prev]);
            return newGift;
        },
        claimGift: (giftId, claimingUserId) => {
            const gift = pendingGifts.find(g => g.id === giftId);
            if (!gift || gift.claimedByUserId) {
                return { success: false, message: 'رابط الهدية غير صالح أو تم استخدامه بالفعل.' };
            }
            
            const updatedGift = { ...gift, claimedByUserId: claimingUserId, claimedAt: new Date().toISOString() };
            setPendingGifts(prev => prev.map(g => g.id === giftId ? updatedGift : g));
        
            addSubscription(
                claimingUserId,
                {
                    workshopId: gift.workshopId,
                    packageId: gift.packageId,
                    attendanceType: gift.attendanceType,
                    paymentMethod: 'GIFT',
                    pricePaid: gift.pricePaid,
                    isGift: true,
                    gifterName: gift.gifterName,
                    gifterPhone: gift.gifterPhone,
                    gifterUserId: gift.gifterUserId,
                    giftMessage: gift.giftMessage,
                },
                true, true
            );
            return { success: true };
        },
        deletePendingGift: (giftId: string) => {
            setPendingGifts(prev => prev.map(g => g.id === giftId ? { ...g, isDeleted: true } : g));
        },
        restorePendingGift: (giftId: string) => {
            setPendingGifts(prev => prev.map(g => g.id === giftId ? { ...g, isDeleted: false } : g));
        },
        permanentlyDeletePendingGift: (giftId: string) => {
            setPendingGifts(prev => prev.filter(g => g.id !== giftId));
        },
        addPartner: (partnerData) => {
            const newPartner: Partner = { ...partnerData, id: `partner-${Date.now()}` };
            setPartners(prev => [...prev, newPartner]);
        },
        updatePartner: (partnerData) => {
            setPartners(prev => prev.map(p => p.id === partnerData.id ? partnerData : p));
        },
        deletePartner: (partnerId) => {
            setPartners(prev => prev.filter(p => p.id !== partnerId));
        },
        addProduct: (productData) => {
            const newProduct: Product = {
                ...productData,
                id: Date.now(),
            };
            setProducts(prev => [...prev, newProduct]);
        },
        updateProduct: (productData) => {
            setProducts(prev => prev.map(p => p.id === productData.id ? productData : p));
        },
        deleteProduct: (productId) => {
            setProducts(prev => prev.map(p => p.id === productId ? { ...p, isDeleted: true } : p));
        },
        restoreProduct: (productId) => {
            setProducts(prev => prev.map(p => p.id === productId ? { ...p, isDeleted: false } : p));
        },
        permanentlyDeleteProduct: (productId) => {
            setProducts(prev => prev.filter(p => p.id !== productId));
        },
        login: (email, phone) => {
            const lowercasedEmail = email.toLowerCase();
            const normalizedPhone = normalizePhoneNumber(phone);
            const user = users.find(u => u.email.toLowerCase() === lowercasedEmail && normalizePhoneNumber(u.phone) === normalizedPhone && !u.isDeleted);
            
            if (user) {
                if (user.sessionId) {
                    return { error: 'concurrent_session' };
                }
                const sessionUser = { ...user, sessionId: new Date().toISOString() };
                setCurrentUser(sessionUser);
                setUsers(prev => prev.map(u => u.id === user.id ? sessionUser : u));
                trackEvent('login', { method: 'normal' }, sessionUser);
                return { user: sessionUser };
            }

            // If no user with both credentials found, provide specific error
            if (users.find(u => u.email.toLowerCase() === lowercasedEmail && !u.isDeleted)) {
                return { error: 'email' }; // "Email is correct but phone number does not match"
            }
            if (users.find(u => normalizePhoneNumber(u.phone) === normalizedPhone && !u.isDeleted)) {
                return { error: 'phone' }; // "Phone number is correct but email does not match"
            }

            return { error: 'not_found' }; // Neither email nor phone found
        },
        logout: () => {
            if (currentUser) {
                trackEvent('logout', {}, currentUser);
                setUsers(prevUsers => prevUsers.map(u => 
                    u.id === currentUser.id ? { ...u, sessionId: undefined } : u
                ));
            }
            setCurrentUser(null);
        },
        register: (fullName, email, phone) => {
            const newUser: User = { id: Date.now(), fullName, email, phone, subscriptions: [], orders: [], notifications: [], creditTransactions: [] };
            setUsers(prev => [...prev, newUser]);
            setCurrentUser(newUser);
            trackEvent('register', {}, newUser);
            if (drhopeData.whatsappNumber) {
                const message = `🎉 تسجيل مستخدم جديد 🎉\n*الاسم:* ${fullName}\n*البريد الإلكتروني:* ${email}\n*الهاتف:* ${phone}`;
                // sendWhatsAppMessage(drhopeData.whatsappNumber, message);
            }
            return newUser;
        },
        addUser: (fullName, email, phone) => {
            const newUser: User = { id: Date.now(), fullName, email, phone, subscriptions: [], orders: [], notifications: [], creditTransactions: [] };
            setUsers(prev => [...prev, newUser]);
            if (drhopeData.whatsappNumber) {
                const message = `👤 مستخدم جديد تمت إضافته بواسطة المسؤول 👤\n*الاسم:* ${fullName}\n*البريد الإلكتروني:* ${email}\n*الهاتف:* ${phone}`;
                // sendWhatsAppMessage(drhopeData.whatsappNumber, message);
            }
            return newUser;
        },
        updateUser: (userId, updates) => {
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...updates } : u));
        },
        checkRegistrationAvailability: (email: string, phone: string): RegistrationAvailability => {
            const lowercasedEmail = email.toLowerCase();
            const normalizedPhone = normalizePhoneNumber(phone);
            const emailUser = users.find(u => u.email.toLowerCase() === lowercasedEmail && !u.isDeleted);
            const phoneUser = users.find(u => normalizePhoneNumber(u.phone) === normalizedPhone && !u.isDeleted);
            return { emailUser, phoneUser };
        },
        deleteUser: (userId) => {
            setUsers(users.map(u => u.id === userId ? { ...u, isDeleted: true } : u));
        },
        restoreUser: (userId) => {
            setUsers(users.map(u => u.id === userId ? { ...u, isDeleted: false } : u));
        },
        permanentlyDeleteUser: (userId) => {
            setUsers(users.filter(u => u.id !== userId));
        },
        addWorkshop: (workshop) => {
            const newWorkshop = { ...workshop, id: Date.now() } as Workshop;
            setWorkshops(prev => [...prev, newWorkshop]);
        },
        updateWorkshop: (workshop) => {
            setWorkshops(prev => prev.map(w => w.id === workshop.id ? workshop : w));
        },
        deleteWorkshop: (workshopId) => {
            setWorkshops(workshops.map(w => w.id === workshopId ? { ...w, isDeleted: true } : w));
        },
        restoreWorkshop: (workshopId) => {
            setWorkshops(workshops.map(w => w.id === workshopId ? { ...w, isDeleted: false } : w));
        },
        permanentlyDeleteWorkshop: (workshopId) => {
            setWorkshops(workshops.filter(w => w.id !== workshopId));
        },
        addSubscription,
        updateSubscription: (userId, subId, updates) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const originalSub = user.subscriptions.find(s => s.id === subId);
                    const newSubscriptions = user.subscriptions.map(sub => sub.id === subId ? { ...sub, ...updates } : sub);
                    const updatedUser = { ...user, subscriptions: newSubscriptions };
                    
                    if (updates.isApproved === true && originalSub?.isApproved !== true) {
                        const sub = newSubscriptions.find(s => s.id === subId);
                        if (sub) {
                            const workshop = workshops.find(w => w.id === sub.workshopId);
                            const message = `✅ أهلاً بكِ ${user.fullName.split(' ')[0]}،\nتم تأكيد وتفعيل اشتراكك في ورشة:\n*${workshop?.title}*\nيمكنك الآن الوصول إلى جميع مزايا الورشة من خلال ملفك الشخصي على الموقع.\nنتمنى لكِ رحلة تعليمية ممتعة!`;
                            // sendWhatsAppMessage(user.phone, message);
                        }
                    }
                    return updatedUser;
                }
                return user;
            }));
        },
        deleteSubscription: (userId, subId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    return {
                        ...user,
                        subscriptions: user.subscriptions.map(s => s.id === subId ? { ...s, isDeleted: true } : s)
                    };
                }
                return user;
            }));
        },
        restoreSubscription: (userId, subId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    return {
                        ...user,
                        subscriptions: user.subscriptions.map(s => s.id === subId ? { ...s, isDeleted: false } : s)
                    };
                }
                return user;
            }));
        },
        permanentlyDeleteSubscription: (userId, subId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    return { ...user, subscriptions: user.subscriptions.filter(s => s.id !== subId) };
                }
                return user;
            }));
        },
        transferSubscription: (userId, fromSubId, toWorkshopId, transferNotes) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const fromSub = user.subscriptions.find(s => s.id === fromSubId);
                    if (!fromSub) return user;
                    const fromWorkshop = workshops.find(w => w.id === fromSub.workshopId);
                    const toWorkshop = workshops.find(w => w.id === toWorkshopId);
                    if (!fromWorkshop || !toWorkshop) return user;

                    const today = new Date().toISOString();
                    
                    const toWorkshopPrice = toWorkshop.price ?? toWorkshop.packages?.[0]?.price ?? 0;
                    const priceDifference = (fromSub.pricePaid ?? 0) - toWorkshopPrice;
                    const creditToAdd = priceDifference > 0 ? priceDifference : 0;

                    const updatedFromSub: Subscription = {
                        ...fromSub,
                        status: SubscriptionStatus.TRANSFERRED,
                        notes: `Transferred to ${toWorkshop.title}${transferNotes ? `. Notes: ${transferNotes}` : ''}`,
                        transferDate: today.split('T')[0],
                    };

                    const activationDate = new Date();
                    let expiryDate = new Date();
                    if (toWorkshop.isRecorded) {
                        expiryDate.setDate(activationDate.getDate() + 90);
                    } else {
                        expiryDate.setFullYear(2099);
                    }

                    const newSub: Subscription = {
                        id: `sub-${Date.now()}`,
                        workshopId: toWorkshopId,
                        activationDate: activationDate.toISOString().split('T')[0],
                        expiryDate: expiryDate.toISOString().split('T')[0],
                        pricePaid: toWorkshopPrice,
                        packageId: undefined, // Transfers don't preserve packages for simplicity
                        status: SubscriptionStatus.ACTIVE,
                        isApproved: true,
                        paymentMethod: fromSub.paymentMethod,
                        notes: `Transferred from ${fromWorkshop.title}${transferNotes ? `. Notes: ${transferNotes}` : ''}`,
                        originalWorkshopId: fromSub.workshopId,
                        transferDate: today.split('T')[0],
                    };
                    
                    const newSubscriptions = user.subscriptions.map(s => s.id === fromSubId ? updatedFromSub : s);
                    newSubscriptions.push(newSub);

                    const notification: Notification = {
                        id: `notif-${Date.now()}`,
                        message: `تم تحويل اشتراكك من ورشة "${fromWorkshop.title}" إلى ورشة "${toWorkshop.title}".`,
                        timestamp: today,
                        read: false,
                        workshopId: toWorkshopId,
                    };
                    
                    const creditTransactions = [...(user.creditTransactions || [])];
                    if (creditToAdd > 0) {
                        const newTransaction: CreditTransaction = {
                            id: `tx-${Date.now()}`,
                            date: today,
                            type: 'addition',
                            amount: creditToAdd,
                            description: `فرق سعر التحويل من ورشة "${fromWorkshop.title}" إلى "${toWorkshop.title}"`,
                        };
                        creditTransactions.push(newTransaction);
                    }

                    const updatedUser = { 
                        ...user, 
                        subscriptions: newSubscriptions, 
                        notifications: [notification, ...user.notifications],
                        internalCredit: (user.internalCredit || 0) + creditToAdd,
                        creditTransactions,
                    };
                    return updatedUser;
                }
                return user;
            }));
        },
        reactivateSubscription: (userId, subId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const subToReactivate = user.subscriptions.find(s => s.id === subId);
                    if (!subToReactivate) return user;
                     const workshop = workshops.find(w => w.id === subToReactivate.workshopId);

                    const updatedUser = {
                        ...user,
                        subscriptions: user.subscriptions.map(s => s.id === subId ? { ...s, status: SubscriptionStatus.ACTIVE, refundDate: undefined, refundMethod: undefined } : s)
                    };

                    return updatedUser;
                }
                return user;
            }));
        },
        enrollWithPendingApproval: (workshopId, packageId, paymentMethod, attendanceType) => {
            if (!currentUser) return;
            const workshop = workshops.find(w => w.id === workshopId);
            if (!workshop) return;
            
            const pkg = workshop.packages?.find(p => p.id === packageId);
            const pricePaid = pkg?.discountPrice ?? pkg?.price ?? workshop.price;

            const newSubscription: Subscription = {
                id: `sub-pending-${Date.now()}`,
                workshopId,
                packageId,
                attendanceType,
                status: SubscriptionStatus.PENDING,
                isApproved: false,
                paymentMethod,
                pricePaid,
                activationDate: new Date().toISOString().split('T')[0],
                expiryDate: new Date().toISOString().split('T')[0],
            };

            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === currentUser.id) {
                    const updatedUser = { ...user, subscriptions: [...user.subscriptions, newSubscription] };
                    return updatedUser;
                }
                return user;
            }));

            const message = `⏳ مرحباً ${currentUser.fullName.split(' ')[0]}،\nتم استلام طلب اشتراكك في ورشة *"${workshop.title}"* وهو الآن قيد المراجعة.\nالخطوة التالية:\nالرجاء إرسال صورة من إثبات التحويل إلى رقم الواتساب الخاص بنا لتفعيل الاشتراك في أقرب وقت.\nشكراً لاهتمامك!`;
            // sendWhatsAppMessage(currentUser.phone, message);
        },
        placeOrder: (userId, orderData, initialStatus) => {
            const newOrder: Order = {
                ...orderData,
                id: `order-${Date.now()}`,
                userId,
                status: initialStatus || OrderStatus.PENDING,
                orderDate: new Date().toISOString(),
            };
            let newUsers: User[] = [];
            setUsers(prevUsers => {
                newUsers = prevUsers.map(user => 
                    user.id === userId ? { ...user, orders: [...user.orders, newOrder] } : user
                );
                return newUsers;
            });
            const user = newUsers.find(u => u.id === userId);
            if (user) {
                const productNames = orderData.products.map(p => {
                    const product = products.find(prod => prod.id === p.productId);
                    return `${product?.name || 'منتج'} (x${p.quantity})`;
                }).join(', ');

                let message = '';
                if (newOrder.status === OrderStatus.PENDING) {
                    message = `🛍️ مرحباً ${user.fullName.split(' ')[0]}،\nتم استلام طلبك للمنتجات التالية وهو الآن قيد المراجعة:\n- ${productNames}\n\n*المبلغ الإجمالي: ${orderData.totalAmount.toFixed(2)} درهم*\n\nالخطوة التالية:\nالرجاء إرسال صورة من إثبات التحويل إلى رقم الواتساب الخاص بنا لتأكيد الطلب.\nشكراً لثقتك!`;
                } else if (newOrder.status === OrderStatus.COMPLETED) {
                    message = `✅ أهلاً بكِ ${user.fullName.split(' ')[0]}،\nتم تأكيد طلبك للمنتجات:\n- ${productNames}\nوهو قيد التجهيز الآن.\nشكراً لطلبك من بوتيك نوايا!`;
                }

                if(message) {
                    // sendWhatsAppMessage(user.phone, message);
                }
            }
            return newOrder;
        },
        confirmOrder: (userId, orderId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const updatedOrders = user.orders.map(order => 
                        order.id === orderId ? { ...order, status: OrderStatus.COMPLETED } : order
                    );
                    const updatedUser = { ...user, orders: updatedOrders };

                    const message = `✅ أهلاً بكِ ${user.fullName.split(' ')[0]}،\nتم تأكيد طلبك رقم *${orderId.substring(0,8)}...* وهو قيد التجهيز الآن.\nشكراً لطلبك من بوتيك نوايا!`;
                    // sendWhatsAppMessage(user.phone, message);
                    
                    return updatedUser;
                }
                return user;
            }));
        },
        updateDrhopeData: (updates) => setDrhopeData(prev => ({...prev, ...updates })),
        addNotificationForMultipleUsers: (userIds, message, workshopId, whatsappMessage) => {
            const today = new Date().toISOString();
            setUsers(prevUsers => prevUsers.map(user => {
                if (userIds.includes(user.id)) {
                    const newNotification: Notification = { id: `notif-${user.id}-${Date.now()}`, message, timestamp: today, read: false, workshopId };
                    const updatedUser = { ...user, notifications: [newNotification, ...user.notifications] };
                    const finalWhatsappMessage = whatsappMessage || `🔔 تنبيه جديد من Nawaya Events 🔔\n\n${message}`;
                    // sendWhatsAppMessage(user.phone, finalWhatsappMessage);
                    return updatedUser;
                }
                return user;
            }));
        },
        markNotificationsAsRead: () => {
            if (!currentUser) return;
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === currentUser.id) {
                    const readNotifications = user.notifications.map(n => ({ ...n, read: true }));
                    const updatedUser = { ...user, notifications: readNotifications };
                    return updatedUser;
                }
                return user;
            }));
        },
        addExpense: (expense) => {
            const newExpense: Expense = { ...expense, id: `exp-${Date.now()}`, date: new Date().toISOString() };
            setExpenses(prev => [...prev, newExpense]);
        },
        updateExpense: (expense) => setExpenses(prev => prev.map(e => e.id === expense.id ? expense : e)),
        deleteExpense: (expenseId) => setExpenses(prev => prev.map(e => e.id === expenseId ? { ...e, isDeleted: true } : e)),
        restoreExpense: (expenseId) => setExpenses(prev => prev.map(e => e.id === expenseId ? { ...e, isDeleted: false } : e)),
        permanentlyDeleteExpense: (expenseId) => setExpenses(prev => prev.filter(e => e.id !== expenseId)),
        addReview: (workshopId, reviewData) => {
            const workshop = workshops.find(w => w.id === workshopId);
            const newReview: Review = {
                ...reviewData,
                id: `rev-${Date.now()}`,
                workshopId,
                date: new Date().toISOString(),
            };
            setWorkshops(prev => prev.map(w => w.id === workshopId ? { ...w, reviews: [...(w.reviews || []), newReview] } : w));
        },
        deleteReview: (workshopId, reviewId) => {
            setWorkshops(prev => prev.map(w => w.id === workshopId ? { ...w, reviews: w.reviews?.map(r => r.id === reviewId ? { ...r, isDeleted: true } : r) } : w));
        },
        restoreReview: (workshopId, reviewId) => {
            setWorkshops(prev => prev.map(w => w.id === workshopId ? { ...w, reviews: w.reviews?.map(r => r.id === reviewId ? { ...r, isDeleted: false } : r) } : w));
        },
        permanentlyDeleteReview: (workshopId, reviewId) => {
            setWorkshops(prev => prev.map(w => w.id === workshopId ? { ...w, reviews: w.reviews?.filter(r => r.id !== reviewId) } : w));
        },
        addBroadcastToHistory: (campaign) => {
            const newCampaign: BroadcastCampaign = { ...campaign, id: `bc-${Date.now()}`, timestamp: new Date().toISOString() };
            setBroadcastHistory(prev => [newCampaign, ...prev]);
        },
        previewEmail: (title, subject, messageHtml) => setEmailPreview({ title, subject, messageHtml }),
        clearEmailPreview: () => setEmailPreview(null),
        updateGlobalCertificateTemplate: (template) => setGlobalCertificateTemplate(template),
        convertToInternalCredit: (userId, subId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const subToConvert = user.subscriptions.find(s => s.id === subId);
                    if (!subToConvert || !subToConvert.pricePaid) return user;
                    const subToConvertWorkshop = workshops.find(w => w.id === subToConvert.workshopId);
        
                    const updatedSub: Subscription = {
                        ...subToConvert,
                        status: SubscriptionStatus.REFUNDED,
                        refundMethod: 'رصيد داخلي',
                        refundDate: new Date().toISOString(),
                        notes: `تم تحويل المبلغ ${subToConvert.pricePaid.toFixed(2)} إلى رصيد داخلي.`,
                    };
        
                    const newCredit = (user.internalCredit || 0) + subToConvert.pricePaid;

                    const newTransaction: CreditTransaction = {
                        id: `tx-${Date.now()}`,
                        date: new Date().toISOString(),
                        type: 'addition',
                        amount: subToConvert.pricePaid,
                        description: `إضافة رصيد من ورشة: "${subToConvertWorkshop?.title || 'غير معروفة'}"`,
                    };
        
                    const updatedUser = {
                        ...user,
                        internalCredit: newCredit,
                        subscriptions: user.subscriptions.map(s => s.id === subId ? updatedSub : s),
                        creditTransactions: [...(user.creditTransactions || []), newTransaction],
                    };
        
                    return updatedUser;
                }
                return user;
            }));
        },
        deleteCreditTransaction: (userId, transactionId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const newTransactions = user.creditTransactions?.map(t => t.id === transactionId ? { ...t, isDeleted: true } : t) || [];
                    const newCredit = recalculateCredit(newTransactions);
                    return { ...user, creditTransactions: newTransactions, internalCredit: newCredit };
                }
                return user;
            }));
        },
        restoreCreditTransaction: (userId, transactionId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const newTransactions = user.creditTransactions?.map(t => t.id === transactionId ? { ...t, isDeleted: false } : t) || [];
                    const newCredit = recalculateCredit(newTransactions);
                    return { ...user, creditTransactions: newTransactions, internalCredit: newCredit };
                }
                return user;
            }));
        },
        permanentlyDeleteCreditTransaction: (userId, transactionId) => {
            setUsers(prevUsers => prevUsers.map(user => {
                if (user.id === userId) {
                    const newTransactions = user.creditTransactions?.filter(t => t.id !== transactionId) || [];
                    const newCredit = recalculateCredit(newTransactions);
                    return { ...user, creditTransactions: newTransactions, internalCredit: newCredit };
                }
                return user;
            }));
        },
        addConsultationRequest: (userId, subject) => {
            const newRequest: ConsultationRequest = {
                id: `consult-${Date.now()}`,
                userId,
                subject,
                status: 'NEW',
                requestedAt: new Date().toISOString(),
            };
            setConsultationRequests(prev => [newRequest, ...prev]);

            const user = users.find(u => u.id === userId);
            if (user && drhopeData.whatsappNumber) {
                const message = `🔔 طلب استشارة جديد 🔔\n*المستخدم:* ${user.fullName}\n*الهاتف:* ${user.phone}\n*الموضوع:* ${subject}`;
                // sendWhatsAppMessage(drhopeData.whatsappNumber, message);
            }
        },
        updateConsultationRequest: (requestId, updates) => {
            let userToNotify: User | undefined;
            let originalStatus: ConsultationRequest['status'] | undefined;
            
            setConsultationRequests(prev => {
                const newRequests = prev.map(req => {
                    if (req.id === requestId) {
                        originalStatus = req.status;
                        return { ...req, ...updates };
                    }
                    return req;
                });
                
                const updatedRequest = newRequests.find(r => r.id === requestId);
            
                if (updatedRequest && updates.status === 'APPROVED' && originalStatus === 'NEW') {
                    userToNotify = users.find(u => u.id === updatedRequest!.userId);
                    if(userToNotify) {
                        const notificationMessage = `تمت الموافقة على طلب الاستشارة. يرجى إتمام الدفع من ملفك الشخصي.`;
                        const whatsappMessage = `✅ تمت الموافقة على طلب الاستشارة الخاص بكِ.\n\nيرجى زيارة ملفك الشخصي على المنصة لإتمام عملية الدفع.`;
                        
                        const userIndex = users.findIndex(u => u.id === userToNotify!.id);
                        if (userIndex > -1) {
                            const newNotification: Notification = { id: `notif-${userToNotify!.id}-${Date.now()}`, message: notificationMessage, timestamp: new Date().toISOString(), read: false };
                             const updatedUsers = [...users];
                             updatedUsers[userIndex].notifications = [newNotification, ...updatedUsers[userIndex].notifications];
                             setUsers(updatedUsers);
                             // sendWhatsAppMessage(userToNotify!.phone, whatsappMessage);
                        }
                    }
                } else if (updatedRequest && updates.status === 'PAID' && originalStatus !== 'PAID') {
                    userToNotify = users.find(u => u.id === updatedRequest!.userId);
                    if (userToNotify && updatedRequest.consultationDate && updatedRequest.consultationTime) {
                        const message = `شكراً لكِ، تم تأكيد دفع رسوم الاستشارة. موعدك مؤكد في ${formatArabicDate(updatedRequest.consultationDate)} الساعة ${formatArabicTime(updatedRequest.consultationTime)}.`;
                        // sendWhatsAppMessage(userToNotify.phone, message);
                    }
                }

                return newRequests;
            });
        },
    }), [currentUser, users, workshops, products, partners, drhopeData, activeTheme, expenses, broadcastHistory, globalCertificateTemplate, emailPreview, notifications, consultationRequests, pendingGifts]);

    return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = (): UserContextType => {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};
import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import { useUser } from '../context/UserContext';
import { ChatBubbleIcon, CloseIcon, PaperAirplaneIcon, LightBulbIcon } from './icons';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const Chatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { workshops } = useUser();
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const initChat = () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        
        const workshopDataForAI = workshops
          .filter(w => w.isVisible && !w.isDeleted)
          .map(w => ({
            id: w.id,
            title: w.title,
            instructor: w.instructor,
            startDate: w.startDate,
            location: w.location,
            isRecorded: w.isRecorded,
            description: w.description?.substring(0, 150) + '...', // Keep it brief
            price: w.price,
            packages: w.packages?.map(p => ({
              name: p.name,
              price: p.price,
              discountPrice: p.discountPrice,
            }))
          }));

        chatRef.current = ai.chats.create({
          model: 'gemini-2.5-flash',
          config: {
            systemInstruction: `أنت مساعد ذكي لمنصة 'نوايا للفعاليات'. مهمتك هي الإجابة على أسئلة المستخدمين حول كل ما يتعلق بالمنصة باللغة العربية فقط. كن ودوداً ومساعداً ومختصراً.

استخدم المعلومات التالية **حصرياً** للإجابة على الأسئلة. لا تذكر أنك تعتمد على بيانات JSON، فقط أجب على السؤال مباشرة.

---

### **1. معلومات الورش المتاحة**
استخدم بيانات الورش (JSON) التي تم تزويدك بها للرد على أسئلة مثل المواعيد، الأسعار، المحتوى، المحاور، المدربين، الموقع (أونلاين، حضوري، مسجلة)، والباقات المتاحة. عند ذكر الأسعار، تأكد من ذكر العملة 'درهم'.

### **2. طريقة استخدام المنصة**

#### **التسجيل وإنشاء حساب:**
- **لإنشاء حساب جديد:** اضغط على 'تسجيل الدخول / إنشاء حساب'، ثم اختر تبويب 'إنشاء حساب'، وأدخل اسمك الكامل، بريدك الإلكتروني، ورقم هاتفك.
- **لتسجيل الدخول:** استخدم بريدك الإلكتروني ورقم هاتفك المسجلين.
- **إذا نسيت بياناتك:** لا توجد حاليًا طريقة آلية لاستعادة كلمة المرور، يرجى التواصل معنا عبر الواتساب للمساعدة.

#### **الاشتراك في ورشة (الدفع):**
1.  بعد العثور على الورشة، اضغط 'عرض التفاصيل والاشتراك'.
2.  اختر الباقة المناسبة واضغط 'التحويل إلى الدفع'.
3.  إذا لم تكن مسجلاً للدخول، سيطلب منك تسجيل الدخول أو إنشاء حساب.
4.  ستظهر لك نافذة لاختيار طريقة الدفع:
    - **الدفع بالبطاقة:** سيتم توجيهك إلى صفحة دفع آمنة.
    - **تحويل بنكي:** ستظهر لك بيانات الحساب البنكي للتحويل.
5.  **مهم جداً:** بعد إتمام أي عملية دفع، يجب إرسال إثبات التحويل عبر الواتساب لتفعيل الاشتراك يدويًا.

#### **سياسة الاسترجاع:**
- يحق للمشتركة استرجاع المبلغ كاملًا قبل بدء الورشة بأسبوع (7 أيام).
- خلال السبعة أيام التي تسبق الورشة، لا يمكن استرجاع المبلغ.

### **3. ملفي الشخصي (خاص بالمشتركات)**

#### **ماذا أجد في ملفي الشخصي؟**
- هو مركزك التعليمي. يمكنك رؤية كل ورشاتك المسجلة فيها، سواء القادمة أو المسجلة.
- يمكنك الوصول إلى روابط البث المباشر (Zoom) للورش الأونلاين.
- يمكنك مشاهدة تسجيلات الورش المسجلة.
- يمكنك تحميل المرفقات والمذكرات الخاصة بالورش.
- يمكنك تحميل شهادات إتمام الورش (إذا كانت متاحة).

#### **كيف أصل للتسجيلات والمرفقات؟**
1.  اذهب إلى 'ملفي الشخصي'.
2.  ابحث عن الورشة المطلوبة واضغط عليها لتوسيع التفاصيل.
3.  ستجد أزرارًا خاصة بـ 'مشاهدة التسجيل' و 'عرض المرفقات'.
4.  **ميثاق الأمانة:** قبل مشاهدة أي تسجيل، سيُطلب منك الموافقة على ميثاق الأمانة الذي ينص على عدم مشاركة أو تسجيل المحتوى.

### **4. عن DRHOPE ومنصة نوايا**
- **منصة نوايا:** هي منصة لتنظيم الفعاليات والورش التعليمية والتطويرية، سواء كانت مباشرة (أونلاين/حضوري) أو مسجلة.
- **DRHOPE:** هو اسم المدربة الرئيسية ومؤسسة المنصة، الدكتورة أمل العتيبي.
- **لمعرفة المزيد عن DRHOPE:** يمكنك من خلال القائمة العلوية مشاهدة فيديو تعريفي، الاطلاع على السيرة الذاتية (CV)، تصفح ألبوم الصور، أو مشاهدة بثوث انستجرام المسجلة.

### **5. آراء المشتركات (التقييمات)**
- **كيف أرى الآراء؟** يمكنك الضغط على 'آراء المشتركات' في القائمة العلوية لعرض جميع التقييمات.
- **كيف أضيف تقييمي؟** بعد انتهاء مدة الورشة، يمكنك الذهاب إلى 'ملفي الشخصي'، فتح تفاصيل الورشة، وستجد قسمًا لإضافة تقييمك وتعليقك.

### **6. التواصل والدعم**
- **للتواصل السريع:** اضغط على أيقونة الواتساب الخضراء الموجودة في زاوية الشاشة.
- **للتواصل الاجتماعي:** تجد روابط حساباتنا (انستجرام، سنابشات، تويتر، إلخ) في أسفل الصفحة (الفوتر).`,
          },
          history: [
            {
              role: "user",
              parts: [{ text: `هذه هي بيانات الورش المتوفرة حالياً بتنسيق JSON. استخدمها للإجابة على أسئلة المستخدمين:\n${JSON.stringify(workshopDataForAI)}` }],
            },
            {
              role: "model",
              parts: [{ text: "فهمت. أنا جاهز للإجابة على أسئلة المستخدمين حول هذه الورش وطريقة استخدام المنصة." }],
            },
          ]
        });

        setMessages([
          { role: 'model', text: 'أهلاً بك في منصة نوايا! كيف يمكنني مساعدتك اليوم في استكشاف ورشاتنا أو طريقة استخدام المنصة؟' }
        ]);
      } catch (error) {
        console.error("Error initializing Gemini Chat:", error);
        setMessages([
          { role: 'model', text: 'عذراً، المساعد الذكي غير متوفر حالياً.' }
        ]);
      }
    };
    initChat();
  }, [workshops]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const inputText = inputRef.current?.value;
    if (!inputText?.trim() || isLoading || !chatRef.current) return;

    const newUserMessage: Message = { role: 'user', text: inputText };
    setMessages(prev => [...prev, newUserMessage]);
    if (inputRef.current) inputRef.current.value = '';
    setIsLoading(true);

    try {
      const responseStream = await chatRef.current.sendMessageStream({ message: inputText });
      
      let currentResponse = '';
      setMessages(prev => [...prev, { role: 'model', text: '' }]);

      for await (const chunk of responseStream) {
        currentResponse += chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].text = currentResponse;
          return newMessages;
        });
      }
    } catch (error) {
      console.error("Gemini API error:", error);
      setMessages(prev => {
        const newMessages = [...prev];
        if (newMessages[newMessages.length - 1].role === 'model' && newMessages[newMessages.length - 1].text === '') {
            newMessages[newMessages.length - 1].text = 'عذراً، حدث خطأ ما. يرجى المحاولة مرة أخرى.';
        } else {
            newMessages.push({ role: 'model', text: 'عذراً، حدث خطأ ما. يرجى المحاولة مرة أخرى.' });
        }
        return newMessages;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="chatbot-fab glowing-chatbot-animation"
        aria-label="افتح المساعد الذكي"
      >
        {isOpen ? <CloseIcon className="w-8 h-8"/> : <ChatBubbleIcon className="w-8 h-8" />}
      </button>

      {isOpen && (
        <div className={`chatbot-window animate-chatbot-in`}>
          <header className="flex-shrink-0 p-4 bg-black/30 flex justify-between items-center border-b border-fuchsia-500/30">
            <div className="flex items-center gap-x-3">
              <LightBulbIcon className="w-6 h-6 text-fuchsia-400"/>
              <h2 className="text-base font-bold text-white">المساعد الذكي</h2>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1 rounded-full hover:bg-white/10">
              <CloseIcon className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-grow p-4 overflow-y-auto space-y-4">
            {messages.map((msg, index) => (
              <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`message-bubble ${msg.role === 'user' ? 'message-bubble-user' : 'message-bubble-model'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                  <div className="message-bubble message-bubble-model typing-indicator">
                      <span></span><span></span><span></span>
                  </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <footer className="flex-shrink-0 p-3 bg-black/30 border-t border-fuchsia-500/30">
            <form onSubmit={handleSend} className="flex items-center gap-x-2">
              <input
                ref={inputRef}
                type="text"
                placeholder="اسأل عن الورشات..."
                className="flex-grow p-2 bg-slate-700/50 border border-slate-600 rounded-lg text-sm text-white focus:ring-1 focus:ring-fuchsia-400 focus:border-fuchsia-400"
                disabled={isLoading}
              />
              <button
                type="submit"
                className="w-10 h-10 flex items-center justify-center rounded-full bg-fuchsia-600 hover:bg-fuchsia-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
                aria-label="إرسال"
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </form>
          </footer>
        </div>
      )}
    </>
  );
};

export default Chatbot;
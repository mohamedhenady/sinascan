'use client';

import { useState, useEffect, useRef } from 'react';
import Header from '@/components/Header';
import LandingPage from '@/components/LandingPage';
import SettingsModal from '@/components/Modals/SettingsModal';
import HistoryModal from '@/components/Modals/HistoryModal';
import ResultsTable from '@/components/ResultsTable';
import { supabase } from '@/lib/supabase';
import { extractInvoiceData } from '@/lib/gemini';
import { Upload, X, Loader2, Image as ImageIcon, CheckCircle2, ChevronLeft, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import MobileBottomNav from '@/components/MobileBottomNav';

const GLOBAL_TRIAL_KEY = process.env.NEXT_PUBLIC_TRIAL_GEMINI_KEY || ''; // سيستخدم هذا المفتاح للفترات التجريبية

interface InvoiceItem {
  name: string;
  quantity: number;
  pharmacistPrice: number;
  vendorDiscount: number;
  additionalDiscount: number;
  tax: number;
}

export default function Home() {
  const [showLanding, setShowLanding] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [isTrial, setIsTrial] = useState(false);
  const [usageCount, setUsageCount] = useState(0);
  const [remainingTrials, setRemainingTrials] = useState(0);
  
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [expectedTotal, setExpectedTotal] = useState(0);
  const [distributorMargin, setDistributorMargin] = useState(0);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    let id = localStorage.getItem('ibnsina_device_id');
    if (!id) {
      id = 'dev_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('ibnsina_device_id', id);
    }
    setDeviceId(id);
    
    const savedKey = localStorage.getItem('ibnsina_gemini_key');
    if (savedKey) setApiKey(savedKey);

    try {
      const { data: license } = await supabase
        .from('licenses')
        .select('*')
        .eq('device_id', id)
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      
      let premium = false;
      let trial = false;

      if (license) {
        setIsPremium(true);
        premium = true;
      } else {
        const { data: usage } = await supabase
          .from('device_usage')
          .select('analysis_count')
          .eq('device_id', id)
          .maybeSingle();
        
        if (usage) {
          setIsTrial(true);
          trial = true;
          setRemainingTrials(Math.max(0, 3 - usage.analysis_count));
          setUsageCount(usage.analysis_count);
        } else {
          const { data: invite } = await supabase
            .from('invite_codes')
            .select('*')
            .eq('used_by_device', id)
            .eq('is_used', true)
            .maybeSingle();
          
          if (invite) {
            setIsTrial(true);
            trial = true;
            setRemainingTrials(3);
          }
        }
      }
      
      if (localStorage.getItem('ibnsina_landing_seen') || premium || trial) {
        setShowLanding(false);
      }
    } catch (e) {
      console.error('Supabase Init Error:', e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const handleAnalysisSuccess = async () => {
      if (!isPremium && remainingTrials > 0) {
        const newCount = 3 - (remainingTrials - 1);
        
        // تحديث قاعدة البيانات
        const { error } = await supabase
          .from('device_usage')
          .upsert({ 
            device_id: deviceId, 
            analysis_count: newCount
          });

        if (!error) {
          setRemainingTrials((prev: number) => prev - 1);
        } else {
          console.error('Usage update error:', error);
        }
      }
    };

    // منع الاستخدام بدون تفعيل
    if (!isPremium && remainingTrials <= 0) {
      window.location.href = '/activate';
      return;
    }

    // استخدام المفتاح الخاص بالمستخدم أو المفتاح العالمي للتجربة
    const activeKey = isPremium ? apiKey : GLOBAL_TRIAL_KEY;

    if (!activeKey) {
      toast.error('لم يتم تكوين مفتاح الـ API بشكل صحيح. يرجى مراجعة الإعدادات أو التواصل مع المطور.');
      if (isPremium) setShowSettings(true);
      return;
    }

    setLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      setPreviewImage(reader.result as string);
      
      try {
        const extracted = await extractInvoiceData(activeKey, base64);
        setItems(extracted.items || []);
        setDistributorMargin(extracted.distributorMargin || 0);
        setExpectedTotal(extracted.expectedTotal || 0);
        
        await handleAnalysisSuccess();
      } catch (err) {
        toast.error('حدث خطأ أثناء الاستخراج: ' + err);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportExcel = async () => {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(items);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "InvoiceData");
    XLSX.writeFile(wb, "sinascan_invoice.xlsx");
    toast.success('تم تصدير ملف Excel بنجاح');
  };

  const handleExportImage = async () => {
    const el = document.getElementById('exportTarget');
    if (el) {
      const html2canvas = (await import('html2canvas')).default;
      html2canvas(el).then(canvas => {
        const link = document.createElement('a');
        link.download = 'sinascan_invoice.png';
        link.href = canvas.toDataURL();
        link.click();
        toast.success('تم تصدير الصورة بنجاح');
      });
    }
  };

  const handleExportPDF = async () => {
    const el = document.getElementById('exportTarget');
    if (el) {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;
      
      toast.promise(
        html2canvas(el).then(canvas => {
          const imgData = canvas.toDataURL('image/png');
          const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'px',
            format: [canvas.width, canvas.height]
          });
          pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
          pdf.save('sinascan_invoice.pdf');
        }),
        {
          loading: 'جاري تجهيز ملف PDF...',
          success: 'تم تصدير ملف PDF بنجاح',
          error: 'حدث خطأ أثناء تصدير PDF'
        }
      );
    }
  };

  return (
    <AnimatePresence mode="wait">
      {showLanding ? (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.5 }}
        >
          <LandingPage 
            onStart={() => {
              setShowLanding(false);
              localStorage.setItem('ibnsina_landing_seen', 'true');
            }} 
            onShowUpgrade={() => window.location.href = '/activate'} 
          />
        </motion.div>
      ) : (
        <motion.main 
          key="dashboard"
          className="container"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Header 
            onOpenSettings={() => setShowSettings(true)}
            onOpenHistory={() => setShowHistory(true)}
            currentUsage={remainingTrials}
            isPremium={isPremium}
            isTrial={isTrial}
          />

          <div className="stepper">
            <div className={`step ${!previewImage ? 'active' : 'completed'}`}>
              {!previewImage ? 1 : <CheckCircle2 size={18} />}
              <span className="step-label">رفع الصورة</span>
            </div>
            <div className={`step ${loading ? 'active' : (items.length > 0 ? 'completed' : '')}`}>
              {loading ? <Loader2 size={18} className="spinner" /> : (items.length > 0 ? <CheckCircle2 size={18} /> : 2)}
              <span className="step-label">تحليل البيانات</span>
            </div>
            <div className={`step ${items.length > 0 && !isSaved ? 'active' : (isSaved ? 'completed' : '')}`}>
              {isSaved ? <CheckCircle2 size={18} /> : 3}
              <span className="step-label">المراجعة والحفظ</span>
            </div>
          </div>

      <div className="upload-section glass-card" style={{ marginTop: '2rem' }}>
        {!previewImage ? (
          <label className="drop-zone">
            <input type="file" hidden onChange={handleFileUpload} accept="image/*" />
            <Upload size={48} className="drop-icon" />
            <h3>اضغط أو اسحب صورة الفاتورة هنا</h3>
            <p>يدعم JPG, PNG</p>
          </label>
        ) : (
          <div className="preview-area">
            <img src={previewImage} alt="Invoice Preview" />
            <button className="btn btn-secondary" onClick={() => { setPreviewImage(null); setItems([]); setIsSaved(false); }}>
              <X size={18} /> إلغاء الصورة
            </button>
          </div>
        )}

        <AnimatePresence>
          {loading && (
            <motion.div 
              className="loading-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Loader2 className="spinner" size={48} />
              <h2 className="animate-text">جاري التحليل بالذكاء الاصطناعي...</h2>
              <div style={{ width: '80%', maxWidth: '400px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginTop: '1rem' }}>
                <motion.div 
                  initial={{ x: '-100%' }}
                  animate={{ x: '200%' }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                  style={{ width: '50%', height: '100%', background: 'linear-gradient(90deg, transparent, var(--accent-secondary), transparent)' }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {items.length > 0 && (
        <ResultsTable 
          items={items}
          distributorMargin={distributorMargin}
          expectedTotal={expectedTotal}
          onUpdateItem={(idx, field, val) => {
            const newItems = [...items];
            (newItems[idx] as any)[field] = val;
            setItems(newItems);
          }}
          onUpdateMargin={setDistributorMargin}
          onUpdateExpected={setExpectedTotal}
          onExportExcel={handleExportExcel}
          onExportImage={handleExportImage}
          onExportPDF={handleExportPDF}
          onSaveHistory={async () => {
            try {
              const { error } = await supabase.from('invoice_history').insert({
                device_id: deviceId,
                total_expected: expectedTotal,
                distributor_margin: distributorMargin,
                items_count: items.length,
                raw_data: items
              });
              if (error) throw error;
              setIsSaved(true);
              toast.success('تم الحفظ في السجل بنجاح!');
            } catch (err) {
              toast.error('حدث خطأ أثناء الحفظ: ' + err);
              console.error(err);
            }
          }}
        />
      )}

      {showSettings && (
        <SettingsModal 
          apiKey={apiKey}
          onClose={() => setShowSettings(false)}
          onSave={async (key) => {
            localStorage.setItem('ibnsina_gemini_key', key);
            setApiKey(key);
            return true;
          }}
        />
      )}

      {/* Activation is now handled on a separate page */}

      {showHistory && (
        <HistoryModal 
          deviceId={deviceId}
          onClose={() => setShowHistory(false)}
          onRestore={(historyItems, historyExpected, historyMargin) => {
            setItems(historyItems);
            setExpectedTotal(historyExpected);
            setDistributorMargin(historyMargin);
          }}
        />
      )}

      <MobileBottomNav 
        onOpenSettings={() => setShowSettings(true)}
        onOpenHistory={() => setShowHistory(true)}
        onOpenUpgrade={() => window.location.href = '/activate'}
        onNewScan={() => { setPreviewImage(null); setItems([]); }}
        isPremium={isPremium}
      />


        </motion.main>
      )}
    </AnimatePresence>
  );
}

'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Key, MessageCircle, CheckCircle2, ChevronRight, ChevronLeft, ShieldCheck, Zap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface ActivationWizardProps {
  onClose: () => void;
  onActivated: (type: 'premium' | 'trial') => void;
  deviceId: string;
}

export default function ActivationWizard({ onClose, onActivated, deviceId }: ActivationWizardProps) {
  const [step, setStep] = useState(1);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerifyCode = async () => {
    if (!inviteCode) return;
    setLoading(true);
    
    try {
      const { data, error } = await supabase
        .from('invite_codes')
        .select('*')
        .eq('code', inviteCode.toUpperCase())
        .eq('is_used', false)
        .single();

      if (error || !data) {
        toast.error('كود الدعوة غير صحيح أو تم استخدامه مسبقاً');
        setLoading(false);
        return;
      }

      // حساب تاريخ انتهاء التجربة (اختياري، يمكننا تركها 3 محاولات فقط أو إضافة مدة)
      const { error: updateError } = await supabase
        .from('invite_codes')
        .update({ 
          is_used: true, 
          used_by_device: deviceId, 
          used_at: new Date().toISOString()
        })
        .eq('id', data.id);

      if (updateError) {
        console.error('Update Error Detail:', updateError);
        const errorMsg = updateError.message || JSON.stringify(updateError);
        toast.error(`فشل تحديث البيانات: ${errorMsg}`);
        setLoading(false);
        return;
      }

      // التحقق من نوع الكود (بريميوم أم تجريبي)
      if (inviteCode.startsWith('GOLD-')) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 60); // صلاحية 60 يوماً
        
        await supabase.from('licenses').upsert({
          device_id: deviceId,
          is_active: true,
          expires_at: expiresAt.toISOString(),
          license_type: 'premium'
        });

        toast.success('تم تفعيل النسخة الكاملة بنجاح! مبروك 🎉');
        onActivated('premium');
      } else {
        toast.success('تم تفعيل الفترة التجريبية بنجاح! (3 محاولات)');
        onActivated('trial');
      }
      
      setStep(4);
    } catch (err: any) {
      console.error('Catch Error Detail:', err);
      const catchMsg = err.message || JSON.stringify(err);
      toast.error(`حدث خطأ غير متوقع: ${catchMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: "مرحباً بك في SinaScan Pro",
      content: (
        <div className="wizard-step">
          <Zap size={48} className="step-icon" />
          <p>أنت على بعد خطوات من تفعيل أقوى نظام لتحليل الفواتير بالذكاء الاصطناعي.</p>
          <div className="benefits-list">
            <div className="benefit"><ShieldCheck size={16} /> استخراج دقيق 100%</div>
            <div className="benefit"><ShieldCheck size={16} /> دعم كامل لصور الواتساب والورق</div>
            <div className="benefit"><ShieldCheck size={16} /> حفظ السجل وتصدير Excel/PDF</div>
          </div>
        </div>
      )
    },
    {
      title: "اختر وسيلة التفعيل",
      content: (
        <div className="wizard-step">
          <div className="option-cards">
            <div className="option-card" onClick={() => setStep(3)}>
              <Key size={32} />
              <h4>كود دعوة</h4>
              <p>استخدم كود لتجربة النظام (3 مرات)</p>
            </div>
            <a 
              href="https://wa.me/201021464469" 
              target="_blank" 
              className="option-card premium"
            >
              <Crown size={32} />
              <h4>النسخة الكاملة</h4>
              <p>تواصل مع المطور للتفعيل الدائم</p>
            </a>
          </div>
        </div>
      )
    },
    {
      title: "أدخل كود الدعوة",
      content: (
        <div className="wizard-step">
          <input 
            type="text" 
            placeholder="مثال: START3" 
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            className="invite-input"
          />
          <p className="hint">أدخل الكود المكون من حروف وأرقام للحصول على 3 عمليات استخراج مجانية.</p>
        </div>
      )
    },
    {
      title: "تم التفعيل بنجاح",
      content: (
        <div className="wizard-step">
          <CheckCircle2 size={64} style={{ color: 'var(--accent-secondary)' }} />
          <h3>مبروك!</h3>
          <p>يمكنك الآن البدء في استخدام النظام فوراً.</p>
        </div>
      )
    }
  ];

  return (
    <div className="modal-overlay">
      <motion.div 
        className="glass-card activation-wizard"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
      >
        <div className="wizard-header">
          <h3>{steps[step-1].title}</h3>
          <div className="step-dots">
            {steps.map((_, i) => (
              <div key={i} className={`dot ${step === i + 1 ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="wizard-body">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
            >
              {steps[step-1].content}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="wizard-footer">
          {step < 4 ? (
            <>
              {step > 1 && (
                <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
                  <ChevronRight size={20} /> السابق
                </button>
              )}
              <div style={{ flex: 1 }} />
              {step === 3 ? (
                <button className="btn btn-primary" onClick={handleVerifyCode} disabled={loading || !inviteCode}>
                  {loading ? 'جاري التحقق...' : 'تفعيل الآن'}
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => setStep(step + 1)}>
                  التالي <ChevronLeft size={20} />
                </button>
              )}
            </>
          ) : (
            <button className="btn btn-primary btn-full" onClick={onClose}>بدء الاستخدام</button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { ChevronRight, Crown, Rocket, CheckCircle2, MessageSquare, ShieldCheck, Zap } from 'lucide-react';

export default function ActivatePage() {
  const router = useRouter();
  const [codeType, setCodeType] = useState<'trial' | 'premium'>('trial');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    let id = localStorage.getItem('ibnsina_device_id');
    if (!id) {
      id = 'dev_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('ibnsina_device_id', id);
    }
    setDeviceId(id);
  }, []);

  const handleActivate = async () => {
    if (!inviteCode) {
      toast.error('يرجى إدخال كود التفعيل');
      return;
    }

    setLoading(true);
    const code = inviteCode.trim();
    const isPremiumCode = code.startsWith('GOLD-') || codeType === 'premium';

    try {
      if (isPremiumCode) {
        // 1. البحث في جدول التراخيص (Premium)
        const { data: licenseData, error: licenseError } = await supabase
          .from('licenses')
          .select('*')
          .eq('license_key', code)
          .maybeSingle();

        if (licenseError || !licenseData) {
          toast.error('كود البريميوم غير صحيح');
          setLoading(false);
          return;
        }

        if (licenseData.device_id && licenseData.device_id !== deviceId) {
          toast.error('هذا الكود مستخدم بالفعل على جهاز آخر');
          setLoading(false);
          return;
        }

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 60);

        const { error: updateError } = await supabase
          .from('licenses')
          .update({
            device_id: deviceId,
            is_active: true,
            expires_at: expiresAt.toISOString()
          })
          .eq('id', licenseData.id);

        if (updateError) throw updateError;
        toast.success('تم تفعيل النسخة البريميوم بنجاح! 🎉');
      } else {
        // 2. البحث في جدول الأكواد التجريبية (Trial)
        const { data: trialData, error: trialError } = await supabase
          .from('invite_codes')
          .select('*')
          .eq('code', code)
          .eq('is_used', false)
          .maybeSingle();

        if (trialError || !trialData) {
          toast.error('الكود التجريبي غير صحيح أو مستخدم مسبقاً');
          setLoading(false);
          return;
        }

        await supabase.from('invite_codes').update({
          is_used: true,
          used_by_device: deviceId,
          used_at: new Date().toISOString()
        }).eq('id', trialData.id);

        await supabase.from('device_usage').upsert({ device_id: deviceId, analysis_count: 0 });
        toast.success('تم تفعيل الفترة التجريبية بنجاح!');
      }

      router.push('/');
    } catch (err: any) {
      console.error('Activation Detail Error:', err);
      const errorMsg = err.message || JSON.stringify(err);
      toast.error(`فشل التفعيل: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen aurora-bg flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card max-w-2xl w-full p-8 md:p-12 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal via-accent-secondary to-teal" />
        
        <div className="mb-10">
          <div className="inline-flex p-4 bg-teal/10 rounded-3xl mb-6 shadow-inner">
            <ShieldCheck size={48} className="text-teal" />
          </div>
          <h1 className="text-4xl font-extrabold mb-3 tracking-tight">تفعيل نظام <span className="text-teal">SinaScan</span></h1>
          <p className="text-gray-400 text-lg">أدخل كود التفعيل للبدء في تحليل فواتيرك بذكاء</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <button 
            onClick={() => setCodeType('trial')}
            className={`activation-card ${codeType === 'trial' ? 'active' : ''}`}
          >
            <Zap className="icon" />
            <div className="text-right">
              <h3>فترة تجريبية</h3>
              <p>3 محاولات تحليل مجانية</p>
            </div>
          </button>

          <button 
            onClick={() => setCodeType('premium')}
            className={`activation-card premium ${codeType === 'premium' ? 'active' : ''}`}
          >
            <Crown className="icon" />
            <div className="text-right">
              <h3>نسخة بريميوم</h3>
              <p>60 يوماً بلا حدود</p>
            </div>
          </button>
        </div>

        <div className="mb-10">
          <label className="block text-sm font-medium mb-3 text-right text-gray-400 px-2">أدخل كود الدعوة</label>
          <div className="relative">
            <input 
              type="text" 
              placeholder={codeType === 'premium' ? 'GOLD-XXXXX' : 'SINA-XXXXX'}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="activation-input"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <motion.button 
            onClick={handleActivate}
            disabled={loading}
            className="btn btn-primary w-full py-5 text-xl font-bold flex items-center justify-center gap-3 shadow-xl"
            whileHover={{ y: -2, boxShadow: '0 10px 25px rgba(0, 186, 165, 0.4)' }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? <span className="animate-spin">🌀</span> : <CheckCircle2 size={28} />}
            تفعيل الاشتراك الآن
          </motion.button>

          <div className="grid grid-cols-2 gap-4">
            <motion.button 
              onClick={() => window.open('https://wa.me/201016629930', '_blank')}
              className="btn btn-secondary py-4 flex items-center justify-center gap-2 border border-teal/30"
              whileHover={{ backgroundColor: 'rgba(0, 186, 165, 0.1)' }}
            >
              <MessageSquare size={20} />
              احصل على الكود
            </motion.button>
            <motion.button 
              onClick={() => router.push('/')}
              className="btn bg-white/5 hover:bg-white/10 text-gray-400 py-4"
            >
              العودة للرئيسية
            </motion.button>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/5 text-xs text-gray-600 flex justify-between items-center px-2">
          <span>معرف الجهاز: <span className="font-mono">{deviceId}</span></span>
          <span className="flex items-center gap-1"><ShieldCheck size={12} /> نظام آمن</span>
        </div>
      </motion.div>

      <style jsx>{`
        .activation-card {
          display: flex;
          align-items: center;
          gap: 1.2rem;
          padding: 1.5rem;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 24px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .activation-card:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.1);
          transform: translateY(-2px);
        }
        .activation-card.active {
          background: rgba(0, 186, 165, 0.08);
          border-color: var(--teal);
          box-shadow: 0 8px 20px rgba(0, 186, 165, 0.15);
        }
        .activation-card.premium.active {
          background: rgba(255, 179, 0, 0.08);
          border-color: #ffb300;
          box-shadow: 0 8px 20px rgba(255, 179, 0, 0.15);
        }
        .activation-card .icon {
          width: 32px;
          height: 32px;
          color: #555;
          transition: all 0.3s ease;
        }
        .activation-card.active .icon {
          color: var(--teal);
          transform: scale(1.1);
        }
        .activation-card.premium.active .icon {
          color: #ffb300;
        }
        .activation-card h3 {
          font-weight: 700;
          font-size: 1.1rem;
          color: #eee;
        }
        .activation-card p {
          font-size: 0.8rem;
          color: #777;
        }
        .activation-input {
          width: 100%;
          padding: 1.2rem;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 18px;
          text-align: center;
          font-size: 1.5rem;
          font-family: monospace;
          letter-spacing: 4px;
          color: white;
          outline: none;
          transition: all 0.3s ease;
        }
        .activation-input:focus {
          border-color: var(--teal);
          background: rgba(0, 0, 0, 0.4);
          box-shadow: 0 0 15px rgba(0, 186, 165, 0.2);
        }
      `}</style>
    </div>
  );
}

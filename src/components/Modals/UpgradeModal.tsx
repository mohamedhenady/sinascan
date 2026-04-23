'use client';

import { useState } from 'react';
import { X, Crown, Smartphone, Landmark, Image as ImageIcon, Send } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

interface UpgradeModalProps {
  onClose: () => void;
  deviceId: string;
  onActivate: (key: string) => Promise<boolean>;
}

export default function UpgradeModal({ onClose, deviceId, onActivate }: UpgradeModalProps) {
  const [licenseKey, setLicenseKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleActivate = async () => {
    if (!licenseKey.trim()) return toast.error('برجاء إدخال الكود');
    setLoading(true);
    const success = await onActivate(licenseKey);
    setLoading(false);
    if (success) {
      toast.success('تم التفعيل بنجاح!');
      setTimeout(() => window.location.reload(), 1500);
    } else {
      toast.error('الكود غير صحيح أو مستخدم');
    }
  };

  const sendWhatsApp = () => {
    const text = encodeURIComponent(`طلب تفعيل النسخة الكاملة\nجهاز: ${deviceId}\n(مرفق صورة إيصال الدفع)`);
    window.open(`https://wa.me/201025272689?text=${text}`);
  };

  return (
    <motion.div 
      className="modal-overlay" 
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div 
        className="modal-content glass-card upgrade-card" 
        onClick={e => e.stopPropagation()}
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
      >
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Crown size={24} /> تفعيل النسخة الكاملة
          </h2>
          <button className="close-btn" onClick={onClose}><X size={24} /></button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <div className="payment-methods">
            <div className="method-box">
              <Smartphone size={24} />
              <p>محفظة إلكترونية</p>
              <strong>201025272689</strong>
            </div>
            <div className="method-box">
              <Landmark size={24} />
              <p>InstaPay</p>
              <strong>201025272689</strong>
            </div>
          </div>
          
          <div className="payment-instruction">
            <p>بعد التحويل (50 ج.م)، قم برفع صورة التحويل واضغط إرسال للحصول على كود التفعيل.</p>
          </div>

          <div className="upgrade-actions" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="input-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                <ImageIcon size={18} /> إثبات الدفع (لقطة شاشة)
              </label>
              <input type="file" accept="image/*" />
            </div>
            
            <button className="btn btn-whatsapp btn-full" onClick={sendWhatsApp}>
              <Send size={18} /> إرسال الإثبات للمطور
            </button>
            
            <div className="divider"><span>أو أدخل الكود إذا كان لديك</span></div>
            
            <div className="input-group">
              <input 
                type="text" 
                placeholder="أدخل كود التفعيل هنا (IBNS-XXXX-...)" 
                value={licenseKey}
                onChange={e => setLicenseKey(e.target.value)}
              />
            </div>
            <button 
              className="btn btn-primary btn-full" 
              onClick={handleActivate}
              disabled={loading}
            >
              {loading ? 'جاري التحقق...' : 'تفعيل النسخة'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

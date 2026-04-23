'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Key, Plus, Trash2, CheckCircle, Clock, RefreshCw, LogOut, ShieldCheck, Crown } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "SinaScan@2024"; // استخدام كلمة المرور من البيئة أو قيمة افتراضية آمنة

export default function AdminPage() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [password, setPassword] = useState('');
  const [codes, setCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthorized) {
      fetchCodes();
    }
  }, [isAuthorized]);

  const fetchCodes = async () => {
    setLoading(true);
    const { data: trialData } = await supabase
      .from('invite_codes')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: premiumData } = await supabase
      .from('licenses')
      .select('*')
      .order('created_at', { ascending: false });
    
    const combined = [
      ...(trialData || []).map(c => ({ ...c, type: 'trial', displayCode: c.code })),
      ...(premiumData || []).map(c => ({ ...c, type: 'premium', displayCode: c.license_key }))
    ];
    
    setCodes(combined);
    setLoading(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthorized(true);
      toast.success('تم تسجيل الدخول بنجاح');
    } else {
      toast.error('كلمة المرور خاطئة');
    }
  };

  const generateCode = async (type: 'trial' | 'premium') => {
    const prefix = type === 'trial' ? 'SINA-' : 'GOLD-';
    const newCode = prefix + Math.random().toString(36).substring(2, 7).toUpperCase();
    
    const table = type === 'trial' ? 'invite_codes' : 'licenses';
    const payload = type === 'trial' ? { code: newCode } : { license_key: newCode, is_active: true };
    
    const { error } = await supabase.from(table).insert(payload);
    
    if (error) toast.error('خطأ في إنشاء الكود');
    else {
      toast.success(`تم إنشاء كود ${type === 'trial' ? 'تجريبي' : 'بريميوم'}: ${newCode}`);
      fetchCodes();
    }
  };

  const deleteCode = async (id: string, type: 'trial' | 'premium') => {
    const table = type === 'trial' ? 'invite_codes' : 'licenses';
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) toast.error('خطأ في الحذف');
    else {
      toast.success('تم الحذف بنجاح');
      fetchCodes();
    }
  };

  if (!isAuthorized) {
    return (
      <div className="admin-login-container">
        <motion.div 
          className="glass-card login-card"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div className="login-header">
            <ShieldCheck size={48} color="var(--accent-secondary)" />
            <h2>لوحة تحكم SinaScan</h2>
          </div>
          <form onSubmit={handleLogin}>
            <input 
              type="password" 
              placeholder="كلمة المرور" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="admin-input"
              autoFocus
            />
            <button className="btn btn-primary btn-full" type="submit">دخول</button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard container">
      <header className="admin-header">
        <div className="admin-title">
          <ShieldCheck size={24} />
          <h1>إدارة الأكواد والاشتراكات</h1>
        </div>
        <div className="admin-actions">
          <button className="btn btn-info" onClick={fetchCodes} disabled={loading}>
            <RefreshCw size={18} className={loading ? 'spinner' : ''} /> تحديث
          </button>
          <button className="btn btn-danger" onClick={() => setIsAuthorized(false)}>
            <LogOut size={18} /> خروج
          </button>
        </div>
      </header>

      <div className="admin-controls-grid">
        <div className="admin-controls glass-card">
          <div className="control-info">
            <h3>أكواد تجريبية (Trial)</h3>
            <p>تعطي 3 محاولات استخراج مجانية.</p>
          </div>
          <button className="btn btn-success" onClick={() => generateCode('trial')}>
            <Plus size={20} /> إنشاء كود تجريبي
          </button>
        </div>

        <div className="admin-controls glass-card premium-control">
          <div className="control-info">
            <h3>أكواد بريميوم (Premium)</h3>
            <p>تفعيل كامل لمدة شهرين (60 يوماً).</p>
          </div>
          <button className="btn btn-primary" onClick={() => generateCode('premium')}>
            <Crown size={20} /> إنشاء كود بريميوم
          </button>
        </div>
      </div>

      <div className="table-container glass-card">
        <table>
          <thead>
            <tr>
              <th>النوع</th>
              <th>الكود</th>
              <th>الحالة</th>
              <th>الجهاز / انتهاء الصلاحية</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {codes.map((item) => (
                <motion.tr 
                  key={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <td>
                    <span className={`badge badge-${item.type}`}>
                      {item.type === 'trial' ? 'تجريبي' : 'بريميوم'}
                    </span>
                  </td>
                  <td className="code-cell"><code>{item.displayCode}</code></td>
                  <td>
                    {item.device_id || item.used_by_device ? (
                      <span className="badge badge-used">مستخدم</span>
                    ) : (
                      <span className="badge badge-available">متاح</span>
                    )}
                  </td>
                  <td className="device-id">
                    {item.type === 'premium' && item.expires_at ? (
                      <span className="expiry-date">ينتهي: {new Date(item.expires_at).toLocaleDateString('ar-EG')}</span>
                    ) : (
                      item.used_by_device || item.device_id || '-'
                    )}
                  </td>
                  <td>
                    <button className="btn-icon text-danger" onClick={() => deleteCode(item.id, item.type)}>
                      <Trash2 size={18} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
            {codes.length === 0 && !loading && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>لا توجد أكواد حالياً</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

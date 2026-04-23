'use client';

import { useState, useEffect } from 'react';
import { X, History as HistoryIcon, Loader2, Eye, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

interface HistoryModalProps {
  onClose: () => void;
  deviceId: string;
  onRestore: (items: any[], expectedTotal: number, distributorMargin: number) => void;
}

export default function HistoryModal({ onClose, deviceId, onRestore }: HistoryModalProps) {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('invoice_history')
        .select('*')
        .eq('device_id', deviceId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error(err);
      toast.error('حدث خطأ أثناء تحميل السجل');
    } finally {
      setLoading(false);
    }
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
        className="modal-content glass-card history-modal-content" 
        onClick={e => e.stopPropagation()}
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
      >
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HistoryIcon size={24} /> سجل الفواتير
          </h2>
          <button className="close-btn" onClick={onClose}><X size={24} /></button>
        </div>

        <div className="modal-body" style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <Loader2 className="spinner" size={32} />
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
              <p>لا توجد فواتير محفوظة بعد.</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item, idx) => {
                const date = new Date(item.created_at).toLocaleDateString('ar-EG', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <motion.div 
                    key={item.id} 
                    className="history-item"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="history-item-details">
                      <h4>فاتورة ({item.items_count} صنف)</h4>
                      <p>{date}</p>
                      <p>إجمالي الفاتورة: {item.total_expected || 0} ج.م</p>
                    </div>
                    <div className="history-actions">
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => {
                          onRestore(item.raw_data, item.total_expected, item.distributor_margin);
                          onClose();
                          toast.success('تم استرجاع الفاتورة بنجاح');
                        }}
                        title="عرض الفاتورة"
                      >
                        <Eye size={18} /> عرض
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

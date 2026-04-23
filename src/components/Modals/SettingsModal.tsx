'use client';

import { useState, useEffect } from 'react';
import { X, Cpu, CheckCircle, AlertTriangle } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
  apiKey: string;
  onSave: (key: string) => Promise<boolean>;
}

export default function SettingsModal({ onClose, apiKey: initialKey, onSave }: SettingsModalProps) {
  const [key, setKey] = useState(initialKey);
  const [status, setStatus] = useState<{ text: string; type: 'success' | 'warning' | 'danger' }>({
    text: initialKey ? 'مُتصل (المفتاح محفوظ)' : 'غير مفعل',
    type: initialKey ? 'success' : 'warning'
  });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!key.trim()) {
      setStatus({ text: 'برجاء إدخال المفتاح', type: 'danger' });
      return;
    }
    setLoading(true);
    setStatus({ text: 'جاري التحقق...', type: 'warning' });
    const success = await onSave(key);
    if (success) {
      setStatus({ text: 'مُتصل بنجاح', type: 'success' });
      setTimeout(onClose, 1000);
    } else {
      setStatus({ text: 'مفتاح غير صحيح', type: 'danger' });
    }
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Cpu size={20} /> إعدادات Gemini API
          </h2>
          <button className="close-btn" onClick={onClose}><X size={24} /></button>
        </div>
        <div className="modal-body">
          <p className="subtitle" style={{ marginBottom: '1.5rem', color: '#8b949e' }}>
            قم بإدخال مفتاح الـ API الخاص بـ Gemini من Google AI Studio لإتاحة خاصية الاستخراج الذكي.
          </p>
          <div className="input-group">
            <label htmlFor="apiKey">API Key (يُحفظ محلياً فقط)</label>
            <input 
              type="password" 
              id="apiKey" 
              value={key} 
              onChange={e => setKey(e.target.value)}
              placeholder="AIzaSy..." 
            />
          </div>
          <div className={`status-badge status-${status.type}`}>
            {status.text}
          </div>
        </div>
        <div className="modal-footer">
          <button 
            className="btn btn-primary" 
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? 'جاري الحفظ...' : 'حفظ وتحقق'}
          </button>
        </div>
      </div>
    </div>
  );
}

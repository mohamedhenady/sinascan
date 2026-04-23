'use client';

import { FileText, Settings, History, Crown, BarChart2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  currentUsage: number;
  isPremium: boolean;
  isTrial: boolean;
}

export default function Header({ onOpenSettings, onOpenHistory, currentUsage, isPremium, isTrial }: HeaderProps) {
  return (
    <header className="glass-header">
      <div className="logo">
        <img src="/logo.png" alt="SinaScan Logo" width={32} height={32} style={{ borderRadius: '8px' }} />
        <h1 className="logo-text">Sina<span>Scan</span></h1>
      </div>
      
      <div className="header-status">
        {isPremium ? (
          <div className="license-badge">
            <Crown size={16} />
            <span>نسخة مدفوعة</span>
          </div>
        ) : isTrial ? (
          <div className="trial-badge active">
            <BarChart2 size={16} />
            <span>فترة تجريبية: <b>{currentUsage}</b> / 3</span>
          </div>
        ) : null}
      </div>

      <div className="header-actions">
        {!isPremium && (
          <motion.button 
            className="btn btn-primary btn-full" 
            onClick={() => window.location.href = '/activate'}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            احصل على الكود
          </motion.button>
        )}

        <motion.button 
          className="btn-icon" 
          onClick={onOpenSettings} 
          title="الإعدادات"
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
          whileTap={{ scale: 0.9 }}
        >
          <Settings size={20} />
        </motion.button>
        <motion.button 
          className="btn-icon" 
          onClick={onOpenHistory} 
          title="السجل"
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
          whileTap={{ scale: 0.9 }}
        >
          <History size={20} />
        </motion.button>
      </div>
    </header>
  );
}

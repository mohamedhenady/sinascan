'use client';

import { Settings, History, Crown, Upload } from 'lucide-react';
import { motion } from 'framer-motion';

interface MobileBottomNavProps {
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenUpgrade: () => void;
  onNewScan: () => void;
  isPremium: boolean;
}

export default function MobileBottomNav({ 
  onOpenSettings, 
  onOpenHistory, 
  onOpenUpgrade, 
  onNewScan,
  isPremium 
}: MobileBottomNavProps) {
  return (
    <nav className="mobile-nav">
      <button className="nav-item" onClick={onNewScan}>
        <Upload size={20} />
        <span>مسح جديد</span>
      </button>
      
      <button className="nav-item" onClick={onOpenHistory}>
        <History size={20} />
        <span>السجل</span>
      </button>

      {!isPremium && (
        <button className="nav-item" onClick={onOpenUpgrade} style={{ color: 'var(--accent-primary)' }}>
          <Crown size={20} />
          <span>ترقية</span>
        </button>
      )}

      <button className="nav-item" onClick={onOpenSettings}>
        <Settings size={20} />
        <span>الإعدادات</span>
      </button>
    </nav>
  );
}

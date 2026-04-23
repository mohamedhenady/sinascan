'use client';

import { FileText, ArrowLeft, Brain, Calculator, ShieldCheck, Gift, Crown, MessageCircle, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

interface LandingPageProps {
  onStart: () => void;
  onShowUpgrade: () => void;
}

export default function LandingPage({ onStart, onShowUpgrade }: LandingPageProps) {
  const scrollToFeatures = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page">
      <div className="decorative-blobs">
        <motion.div 
          className="blob blob-1"
          animate={{ 
            x: [0, 100, 0],
            y: [0, 50, 0],
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        />
        <motion.div 
          className="blob blob-2"
          animate={{ 
            x: [0, -80, 0],
            y: [0, 100, 0],
            scale: [1, 1.3, 1]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />
      </div>
      
      <div className="landing-content">
        <motion.div 
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="hero-section"
        >
          <div className="hero-icon" style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
            <img src="/logo.png" alt="Logo" style={{ width: '120px', height: '120px', borderRadius: '24px', boxShadow: '0 0 30px rgba(0, 186, 165, 0.3)' }} />
          </div>
          <h1 className="animate-text" style={{ fontSize: '3rem', fontWeight: 800, letterSpacing: '-1px' }}>
            المستقبل في Sina<span>Scan</span>
          </h1>
          <p className="hero-subtitle">
            حول فواتير "ابن سينا" الورقية إلى بيانات رقمية دقيقة في ثوانٍ. 
            وفر ساعات من المراجعة اليدوية واعرف التكلفة الحقيقية لأصنافك فوراً.
          </p>
          <div className="hero-actions" style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
            <motion.button 
              className="btn btn-primary btn-large" 
              onClick={onStart}
              whileHover={{ 
                scale: 1.05,
                boxShadow: "0 0 30px rgba(138, 43, 226, 0.5)"
              }}
              whileTap={{ scale: 0.95 }}
            >
              ابدأ الاستخراج الآن <ArrowLeft size={20} />
            </motion.button>
            <motion.button 
              className="btn btn-secondary btn-large" 
              onClick={scrollToFeatures}
              whileHover={{ 
                scale: 1.05,
                backgroundColor: "rgba(255, 255, 255, 0.15)"
              }}
              whileTap={{ scale: 0.95 }}
            >
              اعرف المزيد
            </motion.button>
          </div>
        </motion.div>

        <motion.div 
          id="features" 
          className="features-grid"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.2 }
            }
          }}
        >
          <FeatureCard 
            icon={<Brain size={40} />} 
            title="ذكاء اصطناعي (Gemini)" 
            desc="أحدث نماذج Google لقراءة الجداول المعقدة بدقة مذهلة." 
          />
          <FeatureCard 
            icon={<Calculator size={40} />} 
            title="توزيع التكاليف" 
            desc="توزيع تلقائي لهوامش الربح والضرائب على كل صنف لمعرفة التكلفة الحقيقية." 
          />
          <FeatureCard 
            icon={<FileText size={40} />} 
            title="تصدير البيانات" 
            desc="حول فاتورتك الورقية إلى ملف Excel منظم بضغطة زر واحدة." 
          />
          <FeatureCard 
            icon={<ShieldCheck size={40} />} 
            title="خصوصية تامة" 
            desc="بياناتك وصورك تُعالج بأمان ولا تُحفظ إلا على جهازك الخاص." 
          />
        </motion.div>

        <section className="video-section">
          <div className="video-placeholder">
            <Zap size={48} color="var(--accent-secondary)" />
            <h3>فيديو شرح طريقة الاستخدام</h3>
            <p>سيظهر هنا فيديو توضيحي لكيفية رفع الفواتير واستخراج البيانات</p>
            <motion.button 
              className="btn btn-secondary"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              شاهد العرض التوضيحي
            </motion.button>
          </div>
        </section>

        <div className="pricing-section">
          <h2>خطة الاشتراك</h2>
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="pricing-card premium"
          >
            <div className="pricing-header">
              <span className="plan-name">Premium Plan</span>
              <div className="price">50 ج.م <span className="duration">/ كل شهرين</span></div>
            </div>
            <ul className="pricing-features">
              <li><Crown size={18} /> 3 تحليلات مجانية كفترة تجريبية</li>
              <li><Crown size={18} /> تحليلات غير محدودة بعد التفعيل</li>
              <li><Crown size={18} /> دعم فني مباشر عبر واتساب</li>
              <li><Crown size={18} /> توزيع متقدم لهوامش الربح</li>
            </ul>
            <motion.button 
              className="btn btn-primary btn-full" 
              onClick={() => window.location.href = '/activate'}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              احصل على الكود
            </motion.button>
            <div className="dev-credit">
              بواسطة المطور: <strong>Mohamed Henedy</strong>
            </div>
          </motion.div>
          
          <div className="trial-info">
            <p><Gift size={18} /> تجربة مجانية: 3 عمليات استخراج لكل جهاز</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <motion.div 
      className="feature-card"
      variants={{
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
      }}
      whileHover={{ y: -10, scale: 1.02, borderColor: 'var(--accent-primary)', backgroundColor: 'rgba(138, 43, 226, 0.05)' }}
    >
      {icon}
      <h3>{title}</h3>
      <p>{desc}</p>
    </motion.div>
  );
}

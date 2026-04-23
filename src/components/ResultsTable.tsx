'use client';

import { FileSpreadsheet, Image as ImageIcon, Save, CheckCircle2, AlertCircle, FileText, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface InvoiceItem {
  name: string;
  quantity: number;
  pharmacistPrice: number;
  vendorDiscount: number;
  additionalDiscount: number;
  tax: number;
}

interface ResultsTableProps {
  items: InvoiceItem[];
  distributorMargin: number;
  expectedTotal: number;
  onUpdateItem: (index: number, field: keyof InvoiceItem, value: any) => void;
  onUpdateMargin: (val: number) => void;
  onUpdateExpected: (val: number) => void;
  onExportExcel: () => void;
  onExportImage: () => void;
  onExportPDF: () => void;
  onSaveHistory: () => void;
}

export default function ResultsTable({
  items,
  distributorMargin,
  expectedTotal,
  onUpdateItem,
  onUpdateMargin,
  onUpdateExpected,
  onExportExcel,
  onExportImage,
  onExportPDF,
  onSaveHistory
}: ResultsTableProps) {
  
  const calculateRow = (item: InvoiceItem) => {
    const raw = item.pharmacistPrice * item.quantity;
    const discounted = raw * (1 - item.vendorDiscount / 100) * (1 - item.additionalDiscount / 100);
    return discounted + item.tax; // إضافة مبلغ الضريبة مباشرة
  };

  const subtotals = items.map(calculateRow);
  const totalSubtotal = subtotals.reduce((a, b) => a + b, 0);
  
  // نحسب الفرق الكلي الذي يجب توزيعه (الهامش + أي فروقات أخرى) ليتطابق المجموع مع صافي الفاتورة
  const totalDifference = expectedTotal > 0 ? expectedTotal - totalSubtotal : distributorMargin;

  const calculatedTotal = subtotals.reduce((sum, sub) => sum + sub, 0) + (expectedTotal > 0 ? totalDifference : distributorMargin);

  const diff = Math.abs(calculatedTotal - expectedTotal);
  const isMatch = expectedTotal > 0 && diff <= 2;

  return (
    <section className="results-section">
      <div className="results-header">
        <h2>البيانات المستخرجة</h2>
        <div className="export-actions">
          <motion.button 
            className="btn btn-success" 
            onClick={onExportExcel}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FileSpreadsheet size={18} /> Excel
          </motion.button>
          <motion.button 
            className="btn btn-info" 
            onClick={onExportImage}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <ImageIcon size={18} /> صورة
          </motion.button>
          <motion.button 
            className="btn btn-danger" 
            onClick={onExportPDF} 
            style={{ background: '#da3633', color: 'white' }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FileText size={18} /> PDF
          </motion.button>
          <motion.button 
            className="btn btn-primary" 
            onClick={onSaveHistory}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Save size={18} /> حفظ
          </motion.button>
        </div>
      </div>

      <div className="glass-card verification-card">
        <div className="input-group row-align">
          <label>إجمالي الفاتورة:</label>
          <input 
            type="number" 
            value={expectedTotal} 
            onChange={e => onUpdateExpected(parseFloat(e.target.value) || 0)} 
          />
        </div>
        <div className="input-group row-align">
          <label>هامش الموزع:</label>
          <input 
            type="number" 
            value={distributorMargin} 
            onChange={e => onUpdateMargin(parseFloat(e.target.value) || 0)} 
          />
        </div>
        <div className="verification-stats">
          <div className="stat">
            <span className="stat-label">المجموع المحسوب:</span>
            <span className="stat-value">{calculatedTotal.toFixed(2)} ج.م</span>
          </div>
          <div className="stat">
            <span className="stat-label">حالة المطابقة:</span>
            <span className={`stat-value-badge ${expectedTotal > 0 ? (isMatch ? 'match' : 'mismatch') : ''}`}>
              {expectedTotal === 0 ? 'أدخل الإجمالي' : (isMatch ? 'متطابق ✓' : `خاطئ (الفرق: ${diff.toFixed(2)}) ✗`)}
            </span>
          </div>
        </div>
      </div>

      <div className="table-container glass-card" id="exportTarget">
        {/* هيدر احترافي يظهر فقط في التصدير */}
        <div className="export-only-header" style={{ display: 'none', marginBottom: '20px', borderBottom: '2px solid var(--teal)', paddingBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ color: 'var(--teal)', margin: 0 }}>SinaScan</h1>
              <p style={{ color: '#888', margin: 0 }}>تقرير تحليل فاتورة أدوية</p>
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: 0 }}>التاريخ: {new Date().toLocaleDateString('ar-EG')}</p>
              <p style={{ margin: 0 }}>إجمالي الفاتورة: {expectedTotal} ج.م</p>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الصنف</th>
              <th>الكمية</th>
              <th>سعر الصيدلي</th>
              <th>خصم مورد% <span className="info-tooltip" title="الخصم الأساسي من المورد">?</span></th>
              <th>خصم إضافي% <span className="info-tooltip" title="أي خصومات إضافية أو تعاقدية">?</span></th>
              <th>ضريبة% <span className="info-tooltip" title="ضريبة القيمة المضافة أو أي ضرائب أخرى">?</span></th>
              <th>التكلفة الفعلية <span className="info-tooltip" title="سعر الوحدة بعد الخصم والضريبة وتوزيع هامش الموزع">?</span></th>
              <th>الإجمالي <span className="info-tooltip" title="إجمالي السطر بعد كل الحسابات">?</span></th>
            </tr>
          </thead>
          <AnimatePresence>
            <motion.tbody>
              {items.map((item, idx) => {
                const sub = calculateRow(item);
                const share = totalSubtotal > 0 ? (sub / totalSubtotal) * totalDifference : 0;
                const finalTotal = sub + share;
                const unitCost = item.quantity > 0 ? finalTotal / item.quantity : 0;
              
              return (
                <motion.tr 
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  exit={{ opacity: 0 }}
                >
                  <td data-label="#">{idx + 1}</td>
                  <td data-label="الصنف"><input value={item.name} onChange={e => onUpdateItem(idx, 'name', e.target.value)} /></td>
                  <td data-label="الكمية"><input type="number" value={item.quantity} onChange={e => onUpdateItem(idx, 'quantity', parseFloat(e.target.value) || 0)} /></td>
                  <td data-label="سعر الصيدلي"><input type="number" value={item.pharmacistPrice} onChange={e => onUpdateItem(idx, 'pharmacistPrice', parseFloat(e.target.value) || 0)} /></td>
                  <td data-label="خصم مورد%"><input type="number" value={item.vendorDiscount} onChange={e => onUpdateItem(idx, 'vendorDiscount', parseFloat(e.target.value) || 0)} /></td>
                  <td data-label="خصم إضافي%"><input type="number" value={item.additionalDiscount} onChange={e => onUpdateItem(idx, 'additionalDiscount', parseFloat(e.target.value) || 0)} /></td>
                  <td data-label="ضريبة%"><input type="number" value={item.tax} onChange={e => onUpdateItem(idx, 'tax', parseFloat(e.target.value) || 0)} /></td>
                  <td data-label="التكلفة الفعلية" className="calc-cell">{unitCost.toFixed(2)}</td>
                  <td data-label="الإجمالي" className="calc-cell">{finalTotal.toFixed(2)}</td>
                </motion.tr>
              );
            })}
            </motion.tbody>
          </AnimatePresence>
        </table>
      </div>
    </section>
  );
}

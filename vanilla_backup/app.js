// --- Supabase Config ---
const SUPABASE_URL = 'https://nnermervbmgrcaygezpm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dCXknkfw2hrve0UhPOzELw_u5CwlE4d';

let supabase = null;
try {
    if (window.supabase) {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
} catch (e) {
    console.error("Supabase initialization failed", e);
}

// State
let currentImageBase64 = null;
let currentImageMimeType = null;
let currentItems = [];
let currentDistributorMargin = 0;
let isPremium = false;
let currentUsage = 0;

// Local Storage Keys
const API_KEY_LS = 'gemini_api_key';
const HISTORY_LS = 'ibnsina_history';
const DEVICE_ID_LS = 'ibnsina_device_id';
const LANDING_SEEN_LS = 'ibnsina_landing_seen';

// --- Initialization ---
async function init() {
    console.log("Initializing App...");
    try {
        // 1. Generate/Get Device ID
        let deviceId = localStorage.getItem(DEVICE_ID_LS);
        if (!deviceId) {
            deviceId = 'DEV-' + Math.random().toString(36).substr(2, 9).toUpperCase();
            localStorage.setItem(DEVICE_ID_LS, deviceId);
        }

        // 2. Check Landing Page Visibility
        const landingPage = document.getElementById('landingPage');
        if (landingPage && localStorage.getItem(LANDING_SEEN_LS)) {
            landingPage.classList.add('hidden');
        }

        // 3. Setup Listeners & History
        setupEventListeners();
        renderHistory();

        // 4. Async status check (non-blocking)
        checkTrialStatus().catch(err => console.error("Trial status check failed", err));

        // 5. Restore API Key
        const apiKeyInput = document.getElementById('apiKey');
        const savedKey = localStorage.getItem(API_KEY_LS);
        if (apiKeyInput && savedKey) {
            apiKeyInput.value = savedKey;
            setApiStatus('مُتصل (المفتاح محفوظ)', 'success');
        }
    } catch (err) {
        console.error("Initialization error:", err);
    }
}

// --- Monetization Functions ---
async function checkTrialStatus() {
    const deviceId = localStorage.getItem(DEVICE_ID_LS);
    if (!supabase) return;

    try {
        const { data: license, error: licError } = await supabase
            .from('licenses')
            .select('*')
            .eq('device_id', deviceId)
            .eq('is_active', true)
            .maybeSingle();

        if (license) {
            isPremium = true;
            document.getElementById('trialBadge')?.classList.add('hidden');
            document.getElementById('licenseBadge')?.classList.remove('hidden');
            return;
        }

        const { data: usage, error: useError } = await supabase
            .from('device_usage')
            .select('analysis_count')
            .eq('device_id', deviceId)
            .maybeSingle();

        if (usage) {
            currentUsage = usage.analysis_count;
        } else {
            await supabase.from('device_usage').insert([{ device_id: deviceId, analysis_count: 0 }]);
            currentUsage = 0;
        }

        const usageCountEl = document.getElementById('usageCount');
        if (usageCountEl) usageCountEl.textContent = currentUsage;
        
        if (currentUsage >= 20) {
            const btnExtract = document.getElementById('btnExtract');
            if (btnExtract) {
                btnExtract.disabled = true;
                btnExtract.innerHTML = '<i class="fa-solid fa-lock"></i> انتهت التجربة';
            }
        }
    } catch (e) {
        console.error("Supabase check error:", e);
    }
}

async function incrementUsage() {
    if (isPremium || !supabase) return;
    const deviceId = localStorage.getItem(DEVICE_ID_LS);
    
    currentUsage++;
    const usageCountEl = document.getElementById('usageCount');
    if (usageCountEl) usageCountEl.textContent = currentUsage;

    try {
        await supabase
            .from('device_usage')
            .update({ analysis_count: currentUsage, last_usage: new Date() })
            .eq('device_id', deviceId);
    } catch (e) { console.error("Update usage failed", e); }

    if (currentUsage >= 20) {
        window.showUpgradeModal();
        const btnExtract = document.getElementById('btnExtract');
        if (btnExtract) {
            btnExtract.disabled = true;
            btnExtract.innerHTML = '<i class="fa-solid fa-lock"></i> انتهت التجربة';
        }
    }
}

// --- UI Actions ---
window.startApp = function() {
    const landingPage = document.getElementById('landingPage');
    if (landingPage) {
        localStorage.setItem(LANDING_SEEN_LS, 'true');
        landingPage.style.opacity = '0';
        setTimeout(() => landingPage.classList.add('hidden'), 500);
    }
};

window.scrollToFeatures = function() {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
};

window.showUpgradeModal = function() {
    document.getElementById('upgradeModal')?.classList.remove('hidden');
};

// --- Event Listeners ---
function setupEventListeners() {
    // Helper to add listener only if element exists
    const addSafeListener = (id, event, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(event, fn);
    };

    // Landing Page
    addSafeListener('btnStartApp', 'click', window.startApp);
    addSafeListener('btnScrollFeatures', 'click', window.scrollToFeatures);
    addSafeListener('btnPricingUpgrade', 'click', window.showUpgradeModal);

    // Modals Close
    addSafeListener('btnCloseUpgrade', 'click', () => document.getElementById('upgradeModal')?.classList.add('hidden'));
    addSafeListener('btnCloseSettings', 'click', () => document.getElementById('settingsModal')?.classList.add('hidden'));
    addSafeListener('btnCloseHistory', 'click', () => document.getElementById('historyModal')?.classList.add('hidden'));

    // Modals Open
    addSafeListener('btnSettings', 'click', () => document.getElementById('settingsModal')?.classList.remove('hidden'));
    addSafeListener('btnHistory', 'click', () => {
        renderHistory();
        document.getElementById('historyModal')?.classList.remove('hidden');
    });

    addSafeListener('btnSaveApi', 'click', saveAndVerifyApiKey);

    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', e => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        });
        fileInput.addEventListener('change', e => {
            if (e.target.files.length) handleFile(e.target.files[0]);
        });
    }

    addSafeListener('btnReset', 'click', resetUpload);
    addSafeListener('btnExtract', 'click', performExtraction);
    addSafeListener('expectedTotal', 'input', () => updateVerification());
    
    // Margin Input
    addSafeListener('distributorMarginInput', 'input', (e) => {
        currentDistributorMargin = parseFloat(e.target.value) || 0;
        renderTable();
    });

    addSafeListener('btnExportExcel', 'click', exportToExcel);
    addSafeListener('btnExportImage', 'click', exportToImage);
    addSafeListener('btnSaveHistory', 'click', saveToHistory);

    addSafeListener('btnActivate', 'click', async () => {
        if (!supabase) return alert('خطأ في الاتصال بالسيرفر');
        const key = document.getElementById('licenseKeyInput')?.value.trim();
        const deviceId = localStorage.getItem(DEVICE_ID_LS);
        if (!key) return alert('برجاء إدخال الكود');

        try {
            const { data, error } = await supabase
                .from('licenses')
                .update({ device_id: deviceId })
                .eq('license_key', key)
                .is('device_id', null)
                .select();

            if (data && data.length > 0) {
                alert('تم التفعيل بنجاح!');
                location.reload();
            } else {
                alert('الكود غير صحيح أو مستخدم');
            }
        } catch (e) { alert('حدث خطأ أثناء التفعيل'); }
    });

    addSafeListener('btnSendProof', 'click', () => {
        const deviceId = localStorage.getItem(DEVICE_ID_LS);
        const text = encodeURIComponent(`طلب تفعيل النسخة الكاملة\nجهاز: ${deviceId}\n(مرفق صورة إيصال الدفع)`);
        window.open(`https://wa.me/201025272689?text=${text}`);
    });
}

// --- File Handling ---
function handleFile(file) {
    if (!file.type.startsWith('image/')) return alert('الرجاء رفع صورة صالحة.');
    const reader = new FileReader();
    reader.onload = e => {
        currentImageBase64 = e.target.result.split(',')[1];
        currentImageMimeType = file.type;
        const preview = document.getElementById('imagePreview');
        if (preview) {
            preview.src = e.target.result;
            preview.style.display = 'block';
        }
        document.getElementById('dropZone')?.classList.add('hidden');
        document.getElementById('previewArea')?.classList.remove('hidden');
        document.getElementById('resultsSection')?.classList.add('hidden');
    };
    reader.readAsDataURL(file);
}

function resetUpload() {
    const fileInput = document.getElementById('fileInput');
    if (fileInput) fileInput.value = '';
    currentImageBase64 = null;
    currentImageMimeType = null;
    document.getElementById('dropZone')?.classList.remove('hidden');
    document.getElementById('previewArea')?.classList.add('hidden');
    document.getElementById('resultsSection')?.classList.add('hidden');
}

// --- API Management ---
function setApiStatus(text, type) {
    const el = document.getElementById('apiStatus');
    if (el) {
        el.textContent = text;
        el.className = `status-badge status-${type}`;
    }
}

async function saveAndVerifyApiKey() {
    const key = document.getElementById('apiKey')?.value.trim();
    if (!key) {
        localStorage.removeItem(API_KEY_LS);
        setApiStatus('غير مفعل', 'warning');
        return;
    }

    setApiStatus('جاري التحقق...', 'warning');
    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-goog-api-key': key },
            body: JSON.stringify({ contents: [{ parts: [{ text: "Hello" }] }] })
        });
        if (res.ok) {
            localStorage.setItem(API_KEY_LS, key);
            setApiStatus('مُتصل بنجاح', 'success');
            setTimeout(() => document.getElementById('settingsModal')?.classList.add('hidden'), 1000);
        } else {
            setApiStatus('مفتاح غير صحيح', 'danger');
        }
    } catch (e) { setApiStatus('فشل الاتصال', 'danger'); }
}

// --- Extraction Logic ---
async function performExtraction() {
    if (!isPremium && currentUsage >= 20) {
        window.showUpgradeModal();
        return;
    }

    const apiKey = localStorage.getItem(API_KEY_LS);
    if (!apiKey) {
        alert('الرجاء إدخال وحفظ مفتاح Gemini API من الإعدادات أولاً.');
        document.getElementById('settingsModal')?.classList.remove('hidden');
        return;
    }

    document.getElementById('loadingOverlay')?.classList.remove('hidden');

    try {
        const prompt = `أنت مساعد ذكي متخصص في قراءة فواتير شركة ابن سينا للأدوية.
قم باستخراج البيانات التالية من صورة الفاتورة وأعد الناتج بصيغة JSON فقط بدون أي نصوص أو علامات Markdown.
تعليمات مهمة جداً:
- سعر الصيدلي هو السعر النهائي للوحدة.
- استخرج خصم المورد وخصم ابن سينا من الملخص أسفل الفاتورة فقط.
- distributorMargin: مبلغ هامش الموزع بالجنيه من الملخص.`;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-goog-api-key': apiKey },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inlineData: { mimeType: currentImageMimeType || "image/jpeg", data: currentImageBase64 } }
                    ]
                }]
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'API Request Failed');

        const textResponse = data.candidates[0].content.parts[0].text;
        parseInvoiceJSON(textResponse);
        await incrementUsage();

    } catch (err) {
        alert(`حدث خطأ: ${err.message}`);
    } finally {
        document.getElementById('loadingOverlay')?.classList.add('hidden');
    }
}

function parseInvoiceJSON(jsonText) {
    try {
        const cleanedText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
        const extractedData = JSON.parse(cleanedText);
        currentItems = extractedData.items || [];
        currentDistributorMargin = extractedData.distributorMargin || 0;
        const marginInput = document.getElementById('distributorMarginInput');
        if (marginInput) marginInput.value = currentDistributorMargin;
        const expTotal = document.getElementById('expectedTotal');
        if (expTotal && extractedData.expectedTotal) expTotal.value = extractedData.expectedTotal;
        renderTable();
        document.getElementById('resultsSection')?.classList.remove('hidden');
    } catch (e) { alert("حدث خطأ في تحليل البيانات."); }
}

function renderTable() {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    
    const itemCalcs = currentItems.map(item => {
        const raw = (item.pharmacistPrice || 0) * (item.quantity || 0);
        const sub = raw * (1 - (item.vendorDiscount || 0)/100) * (1 - (item.additionalDiscount || 0)/100) * (1 + (item.tax || 0)/100);
        return { sub };
    });

    const subtotalSum = itemCalcs.reduce((sum, c) => sum + c.sub, 0);
    let totalSum = 0;

    currentItems.forEach((item, index) => {
        const sub = itemCalcs[index].sub;
        const marginShare = subtotalSum > 0 ? (sub / subtotalSum) * currentDistributorMargin : 0;
        const itemTotal = sub + marginShare;
        const unitCost = item.quantity > 0 ? (itemTotal / item.quantity) : 0;
        totalSum += itemTotal;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><input type="text" value="${item.name || ''}" onchange="updateItem(${index}, 'name', this.value)"></td>
            <td><input type="number" value="${item.quantity || 0}" oninput="updateItem(${index}, 'quantity', this.value)"></td>
            <td><input type="number" value="${item.pharmacistPrice || 0}" oninput="updateItem(${index}, 'pharmacistPrice', this.value)"></td>
            <td><input type="number" value="${item.vendorDiscount || 0}" oninput="updateItem(${index}, 'vendorDiscount', this.value)"></td>
            <td><input type="number" value="${item.additionalDiscount || 0}" oninput="updateItem(${index}, 'additionalDiscount', this.value)"></td>
            <td><input type="number" value="${item.tax || 0}" oninput="updateItem(${index}, 'tax', this.value)"></td>
            <td class="calc-cell">${unitCost.toFixed(2)}</td>
            <td class="calc-cell">${itemTotal.toFixed(2)}</td>
        `;
        tableBody.appendChild(tr);
    });

    const calcTotalEl = document.getElementById('calculatedTotal');
    if (calcTotalEl) calcTotalEl.textContent = `${totalSum.toFixed(2)} ج.م`;
    updateVerification(totalSum);
}

function updateItem(index, field, value) {
    currentItems[index][field] = field === 'name' ? value : parseFloat(value) || 0;
    renderTable();
}

function updateVerification(calcTotal) {
    const calc = calcTotal || parseFloat(document.getElementById('calculatedTotal')?.textContent || 0);
    const expected = parseFloat(document.getElementById('expectedTotal')?.value || 0);
    const statusEl = document.getElementById('verificationStatus');
    if (!statusEl) return;

    if (expected === 0) {
        statusEl.textContent = 'أدخل الإجمالي للمطابقة';
        statusEl.className = 'stat-value-badge';
        return;
    }

    const diff = Math.abs(calc - expected);
    if (diff <= 2) {
        statusEl.textContent = 'متطابق ✓';
        statusEl.className = 'stat-value-badge match';
    } else {
        statusEl.textContent = `خاطئ (الفرق: ${diff.toFixed(2)}) ✗`;
        statusEl.className = 'stat-value-badge mismatch';
    }
}

function exportToExcel() {
    if (!currentItems.length) return;
    const data = currentItems.map(item => ({ "الصنف": item.name, "الكمية": item.quantity, "السعر": item.pharmacistPrice }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, `Invoice_${Date.now()}.xlsx`);
}

function exportToImage() {
    const target = document.getElementById('exportTarget');
    if (target && window.html2canvas) {
        window.html2canvas(target, { scale: 2 }).then(canvas => {
            const link = document.createElement('a');
            link.download = `Invoice_${Date.now()}.png`;
            link.href = canvas.toDataURL();
            link.click();
        });
    }
}

function saveToHistory() {
    const record = { id: Date.now(), date: new Date().toLocaleString('ar-EG'), items: [...currentItems], total: document.getElementById('calculatedTotal')?.textContent };
    let history = JSON.parse(localStorage.getItem(HISTORY_LS) || '[]');
    history.unshift(record);
    localStorage.setItem(HISTORY_LS, JSON.stringify(history));
    alert('تم الحفظ بنجاح.');
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem(HISTORY_LS) || '[]');
    const list = document.getElementById('historyList');
    if (!list) return;
    list.innerHTML = history.length ? '' : '<p>لا يوجد سجل.</p>';
    history.forEach(record => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `<div><h4>${record.date}</h4><p>${record.total}</p></div>
                         <button class="btn btn-secondary" onclick="loadHistory(${record.id})">عرض</button>`;
        list.appendChild(div);
    });
}

window.loadHistory = function(id) {
    const record = JSON.parse(localStorage.getItem(HISTORY_LS)).find(h => h.id === id);
    if(record) { 
        currentItems = record.items; 
        renderTable(); 
        document.getElementById('historyModal')?.classList.add('hidden'); 
        document.getElementById('resultsSection')?.classList.remove('hidden'); 
    }
};

init();


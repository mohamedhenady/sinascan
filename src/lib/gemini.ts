export async function extractInvoiceData(apiKey: string, base64Image: string) {
  const PROMPT = `أنت خبير في تحليل فواتير شركة "ابن سينا فارما". اقرأ الفاتورة بدقة متناهية واستخرج كافة البيانات.

تعليمات هامة جداً:
1. استخرج كااااافة الأصناف الموجودة في الجدول (تأكد من استخراج جميع السطور، الفاتورة غالباً تحتوي على 10-15 صنف).
2. سعر الصيدلي (pharmacistPrice): هو السعر المكتوب في خانة "سعر الصيدلي". لاحظ أن هذا السعر في ابن سينا يكون غالباً هو السعر المخصوم بالفعل.
3. الخصومات: إذا كان سعر الصيدلي هو السعر النهائي المخصوم، اجعل vendorDiscount قيمته 0 لتجنب الحساب المزدوج، إلا إذا وجد خصم إضافي واضح.
4. الضريبة (tax): استخرج مبلغ الضريبة لكل صنف من خانة "إجمالي ق م" في سطر الصنف. إذا كانت الخانة فارغة ضع 0.
5. التكرار والكميات: إذا وجدت الصنف مكتوباً أكثر من مرة (بسبب البونص أو الباتشات)، قم بجمعه في صنف واحد مع جمع إجمالي الكمية له. إذا وجدت خانة "إجمالي الكمية"، استخدمها كقيمة لـ quantity.
6. الملخص السفلي: استخرج "صافي الفاتورة" (expectedTotal) و "هامش الموزع" (distributorMargin) بدقة.
يجب أن يكون الناتج JSON فقط:
{
  "items": [
    { "name": "...", "quantity": 1, "pharmacistPrice": 64, "vendorDiscount": 0, "additionalDiscount": 0, "tax": 0 }
  ],
  "distributorMargin": 21,
  "expectedTotal": 1601.57
}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey 
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: PROMPT },
            { inlineData: { mimeType: "image/jpeg", data: base64Image } }
          ]
        }]
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'API Error');

    const text = data.candidates[0].content?.parts?.[0]?.text;
    if (!text) throw new Error("لم يتم العثور على نص.");

    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const jsonStr = cleanedText.match(/\{[\s\S]*\}/)?.[0] || '{}';
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error('Gemini Error:', error);
    throw error;
  }
}

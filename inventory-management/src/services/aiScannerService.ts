export const extractInvoiceData = async (base64Image: string, apiKey: string) => {
  if (!apiKey) {
    throw new Error("لم يتم تكوين مفتاح API. يرجى إضافته في إعدادات النظام.");
  }

  const prompt = `أنت محاسب محترف ومساعد ذكي لقراءة الفواتير.
الصورة المرفقة هي فاتورة مشتريات (غالباً باللغة العربية).
مهمتك هي استخراج المنتجات الموجودة في الفاتورة فقط (اسم الصنف، الكمية، السعر الفردي، والإجمالي لكل صنف إذا كان متوفراً).
تجاهل أي تفاصيل أخرى مثل اسم المتجر أو رقم الفاتورة أو الإجمالي النهائي.

يجب أن تقوم بإرجاع الاستجابة حصرياً كـ JSON Array يحتوي على الكائنات بالشكل التالي:
[
  {
    "name": "اسم المنتج كما هو في الفاتورة",
    "quantity": 10,
    "price": 5.5
  }
]
- تأكد من تحويل الكمية والسعر إلى أرقام (Numbers).
- إذا كان هناك خصم لكل منتج، يمكنك خصمه أو وضع السعر النهائي للقطعة.
- لا ترجع أي نصوص إضافية، فقط مصفوفة الـ JSON.`;

  // Extract mime type and base64 data correctly
  const match = base64Image.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
  const mimeType = match ? match[1] : "image/jpeg";
  const base64Data = match ? match[2] : base64Image.replace(/^data:image\/[a-zA-Z+.-]+;base64,/, "");

  // Dynamically fetch available models to avoid 'not found' errors
  let supportedModels: string[] = ["models/gemini-1.5-flash"];
  try {
    const modelsRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (modelsRes.ok) {
      const modelsData = await modelsRes.json();
      const supported = modelsData.models?.filter((m: any) => 
        m.supportedGenerationMethods?.includes('generateContent') && 
        m.name.includes('gemini')
      );
      if (supported && supported.length > 0) {
        // Sort them by preference
        const sorted = supported.sort((a: any, b: any) => {
          const score = (name: string) => {
            if (name.includes('1.5-flash') && !name.includes('8b')) return 10;
            if (name.includes('1.5-flash-8b')) return 9;
            if (name.includes('flash')) return 8;
            if (name.includes('1.5-pro')) return 7;
            if (name.includes('pro')) return 6;
            return 1;
          };
          return score(b.name) - score(a.name);
        });
        supportedModels = sorted.map((m: any) => m.name);
      }
    }
  } catch (err) {
    console.warn("Failed to fetch models list, proceeding with default.");
  }

  let lastApiMsg = "";

  for (const targetModel of supportedModels) {
    try {
      const modelEndpoint = targetModel.replace('models/', '');
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelEndpoint}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data
                  }
                }
              ]
            }
          ]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        const apiMsg = errorData.error?.message || "";
        lastApiMsg = apiMsg;
        
        const isOverloaded = response.status === 503 || response.status === 429 || apiMsg.toLowerCase().includes("high demand") || apiMsg.toLowerCase().includes("overloaded") || apiMsg.toLowerCase().includes("quota");
        
        if (isOverloaded) {
          console.warn(`Model ${targetModel} overloaded. Trying next...`);
          continue; // Try next model
        } else {
          throw new Error("حدث خطأ أثناء التواصل مع سيرفر الذكاء الاصطناعي. (" + apiMsg + ")");
        }
      }

      const data = await response.json();
      const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!textResponse) {
        throw new Error("لم يتم استرجاع استجابة صالحة من الذكاء الاصطناعي.");
      }

      try {
        // Attempt to extract JSON from the text in case it's wrapped in markdown blocks
        const jsonMatch = textResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        return JSON.parse(textResponse);
      } catch (err) {
        console.error("JSON Parsing Error:", err, "Response Text:", textResponse);
        throw new Error("فشل في فهم المخرجات من الذكاء الاصطناعي، يرجى محاولة رفع صورة أوضح.");
      }
    } catch (err: any) {
      if (err.message && !err.message.includes("high demand") && !err.message.includes("overloaded")) {
         throw err;
      }
    }
  }

  throw new Error("عذراً، سيرفرات الذكاء الاصطناعي تواجه ضغطاً شديداً حالياً. يرجى المحاولة بعد قليل. (" + lastApiMsg + ")");
};

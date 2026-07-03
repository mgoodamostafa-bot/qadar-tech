import { getFirestore } from 'firebase-admin/firestore';

export const handleIncomingQuery = async (text: string, tenantId: string, senderId: string): Promise<string> => {
  try {
    const db = getFirestore();
    const input = text.trim().toLowerCase();
    
    if (input === '0' || input === 'تصفير' || input === 'الاوامر' || input === 'مساعدة') {
      return `مرحباً بك! أنا مساعدك الآلي لإدارة المتجر 🤖
      
إليك قائمة الأوامر المتاحة:
📦 *المنتجات* - لعرض جميع المنتجات
🔍 *بحث [اسم]* - للبحث عن منتج (مثال: بحث شاي)
⚠️ *نواقص* - لعرض المنتجات التي قاربت على النفاذ
👤 *العملاء* - لعرض بيانات العملاء
📈 *مبيعات اليوم* - لعرض مبيعات اليوم
📊 *كل المبيعات* - لعرض ملخص المبيعات
🔥 *الاكثر مبيعا* - لمعرفة المنتج الأكثر مبيعاً
🛒 *بيع [المنتج] [الكمية] [السعر]* - لتسجيل بيع (مثال: بيع شاي 2 50)`;
    }

    if (input.startsWith('بحث ')) {
      const query = input.replace('بحث ', '').trim();
      const snap = await db.collection('products').get();
      const matched: any[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        if (data.name && data.name.toLowerCase().includes(query)) {
          matched.push(`📦 **${data.name}**: الكمية: ${data.quantity}، السعر: ${data.retailPrice}`);
        }
      });
      return matched.length > 0 ? `نتائج البحث عن "${query}":\n\n` + matched.join('\n') : `❌ لا يوجد منتج يطابق "${query}"`;
    }

    if (input === 'المنتجات' || input === 'كل المنتجات') {
      const snap = await db.collection('products').get();
      const all: any[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        all.push(`📦 **${data.name}**: الكمية: ${data.quantity}، السعر: ${data.retailPrice}`);
      });
      return all.length > 0 ? `قائمة المنتجات المتوفرة:\n\n` + all.join('\n') : '❌ المخزن فارغ لا يوجد منتجات';
    }

    if (input === 'نواقص' || input === 'النواقص') {
      const snap = await db.collection('products').get();
      const lowStock: any[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        if (data.quantity <= (data.reorderLevel || 5)) {
          lowStock.push(`⚠️ **${data.name}**: الكمية المتبقية: ${data.quantity}`);
        }
      });
      return lowStock.length > 0 ? `المنتجات التي قاربت على النفاذ:\n\n` + lowStock.join('\n') : '✅ جميع المنتجات كمياتها جيدة';
    }

    if (input === 'العملاء' || input === 'عملاء') {
      const snap = await db.collection('customers').get();
      const customers: any[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        customers.push(`👤 **${data.name}** - 📱 ${data.phone} (إجمالي المشتريات: ${data.totalPurchases || 0})`);
      });
      return customers.length > 0 ? `قائمة العملاء الكرام:\n\n` + customers.join('\n') : '❌ لا يوجد عملاء مسجلين بعد';
    }

    if (input === 'مبيعات اليوم') {
      const today = new Date().toISOString().split('T')[0];
      const snap = await db.collection('sales').where('createdAt', '>=', today).get();
      let total = 0;
      let count = 0;
      snap.forEach(doc => {
        total += doc.data().total || 0;
        count++;
      });
      return `📈 **مبيعات اليوم:**\nعدد الفواتير: ${count}\nإجمالي الإيرادات: ${total} ج.م`;
    }

    if (input === 'كل المبيعات') {
      const snap = await db.collection('sales').get();
      let total = 0;
      let count = 0;
      snap.forEach(doc => {
        total += doc.data().total || 0;
        count++;
      });
      return `📊 **كل المبيعات:**\nإجمالي عدد الفواتير التاريخية: ${count}\nإجمالي الإيرادات التاريخية: ${total} ج.م`;
    }

    if (input === 'الاكثر مبيعا' || input === 'الأكثر مبيعا' || input === 'الاكثر مبيعات') {
      const snap = await db.collection('sales').get();
      const productCounts: Record<string, number> = {};
      snap.forEach(doc => {
        const data = doc.data();
        if (data.items) {
          data.items.forEach((item: any) => {
            const qty = Number(item.quantity) || 0;
            productCounts[item.productName] = (productCounts[item.productName] || 0) + qty;
          });
        }
      });
      
      let bestProduct = '';
      let maxQty = 0;
      for (const [name, qty] of Object.entries(productCounts)) {
        if (qty > maxQty) {
          maxQty = qty;
          bestProduct = name;
        }
      }
      
      return bestProduct ? `🔥 **المنتج الأكثر مبيعاً هو:**\n📦 ${bestProduct} (بإجمالي ${maxQty} قطعة مباعة)` : '❌ لا توجد مبيعات كافية لتحديد المنتج الأكثر مبيعاً';
    }

    if (input.startsWith('بيع ')) {
      // بيع شاي 2 50
      const parts = input.replace('بيع ', '').trim().split(' ');
      if (parts.length >= 3) {
        const price = Number(parts.pop());
        const quantity = Number(parts.pop());
        const productName = parts.join(' ');
        
        if (isNaN(price) || isNaN(quantity)) {
          return '❌ صيغة خاطئة! أرجو كتابة الأمر بهذا الشكل: بيع [المنتج] [الكمية] [السعر]\nمثال: بيع شاي 2 50';
        }

        const totalAmount = quantity * price;
        const newSaleRef = db.collection('sales').doc();
        await newSaleRef.set({
          id: newSaleRef.id,
          customerName: 'عميل نقدي',
          customerId: '',
          subtotal: totalAmount,
          discount: 0,
          tax: 0,
          total: totalAmount,
          paid: totalAmount,
          remaining: 0,
          paymentMethod: 'cash',
          status: 'delivered',
          createdAt: new Date().toISOString(),
          items: [{
            productId: 'custom',
            productName: productName,
            quantity: quantity,
            price: price,
            discount: 0,
            isSubUnit: false,
            selectedUnit: 'قطعة'
          }]
        });
        return `✅ **تم تسجيل المبيعة بنجاح!**\n🛒 المنتج: ${productName}\n📦 الكمية: ${quantity}\n💰 السعر للقطعة: ${price}\n🧾 الإجمالي: ${totalAmount} ج.م`;
      } else {
        return '❌ صيغة خاطئة! أرجو كتابة الأمر بهذا الشكل: بيع [المنتج] [الكمية] [السعر]\nمثال: بيع شاي 2 50';
      }
    }

    // Default response
    return `عذراً، لم أفهم الأمر "${text}".\n\nأرسل "الاوامر" لعرض قائمة الأوامر المتاحة.`;
    
  } catch (error: any) {
    console.error('Error handling query:', error);
    return '⚠️ عذراً، حدث خطأ أثناء تنفيذ الأمر: ' + (error.message || 'خطأ غير معروف');
  }
};

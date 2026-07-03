import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Product } from "../data/types";
import { Card, CardHeader, CardTitle, CardContent, Button } from "../components/ui";

const INITIAL_FORM_DATA = {
  name: "",
  category: "",
  quantity: "" as any,
  wholesalePrice: "" as any,
  retailPrice: "" as any,
  minimumPrice: "" as any,
  reorderLevel: 10 as any,
  barcode: "",
  expiryDate: "",
  unit: "قطعة",
  subUnit: "",
  conversionFactor: 1 as any,
  subUnitWholesalePrice: "" as any,
  subUnitRetailPrice: "" as any,
  subUnitMinimumPrice: "" as any,
};

export default function NewProduct() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addProduct, updateProduct } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingProduct, setExistingProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (id) {
      const prod = state.products.find((p) => p.id === id);
      if (prod) {
        setExistingProduct(prod);
        setFormData({
          name: prod.name,
          category: prod.category || "",
          quantity: prod.quantity,
          wholesalePrice: prod.wholesalePrice,
          retailPrice: prod.retailPrice,
          minimumPrice: (prod.minimumPrice !== undefined && prod.minimumPrice !== null) ? prod.minimumPrice : "",
          reorderLevel: prod.reorderLevel,
          barcode: prod.barcode,
          expiryDate: prod.expiryDate || "",
          unit: prod.unit || "قطعة",
          subUnit: prod.subUnit || "",
          conversionFactor: prod.conversionFactor || 1,
          subUnitWholesalePrice: (prod.subUnitWholesalePrice !== undefined && prod.subUnitWholesalePrice !== null) ? prod.subUnitWholesalePrice : "",
          subUnitRetailPrice: (prod.subUnitRetailPrice !== undefined && prod.subUnitRetailPrice !== null) ? prod.subUnitRetailPrice : "",
          subUnitMinimumPrice: (prod.subUnitMinimumPrice !== undefined && prod.subUnitMinimumPrice !== null) ? prod.subUnitMinimumPrice : "",
        });
      } else {
        showToast("error", "المنتج غير موجود");
        navigate("/products");
      }
    } else {
      setExistingProduct(null);
      setFormData(INITIAL_FORM_DATA);
    }
  }, [id, state.products, navigate]);

  const handleNumberChange = (field: string, val: string) => {
    setFormData((prev: any) => {
      const updated = { ...prev, [field]: val };
      
      // Auto calculations for sub-units
      if (prev.subUnit && updated.conversionFactor) {
        const factor = Number(updated.conversionFactor) || 1;
        if (field === "wholesalePrice") {
          updated.subUnitWholesalePrice = val === "" ? "" : Number((Number(val) / factor).toFixed(2));
        } else if (field === "retailPrice") {
          updated.subUnitRetailPrice = val === "" ? "" : Number((Number(val) / factor).toFixed(2));
        } else if (field === "minimumPrice") {
          updated.subUnitMinimumPrice = val === "" ? "" : Number((Number(val) / factor).toFixed(2));
        } else if (field === "conversionFactor") {
          updated.subUnitWholesalePrice = updated.wholesalePrice === "" ? "" : Number((Number(updated.wholesalePrice) / factor).toFixed(2));
          updated.subUnitRetailPrice = updated.retailPrice === "" ? "" : Number((Number(updated.retailPrice) / factor).toFixed(2));
          updated.subUnitMinimumPrice = updated.minimumPrice === "" ? "" : Number((Number(updated.minimumPrice) / factor).toFixed(2));
        }
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const buyPrice = Number(formData.wholesalePrice) || 0;
    const sellPrice = Number(formData.retailPrice) || 0;
    const minPrice = formData.minimumPrice === "" ? sellPrice : (Number(formData.minimumPrice) || 0);

    if (sellPrice < buyPrice) {
      showToast("warning", "تنبيه: سعر البيع أقل من سعر الشراء (خسارة)");
    }
    if (minPrice > sellPrice) {
      showToast("error", "خطأ: الحد الأدنى للسعر لا يمكن أن يكون أكبر من سعر البيع");
      return;
    }

    if (formData.subUnit) {
      const subBuy = Number(formData.subUnitWholesalePrice) || 0;
      const subSell = Number(formData.subUnitRetailPrice) || 0;
      const subMin = formData.subUnitMinimumPrice === "" ? subSell : (Number(formData.subUnitMinimumPrice) || 0);

      if (subSell < subBuy) {
        showToast("warning", "تنبيه: سعر بيع التجزئة أقل من سعر شراء التجزئة");
      }
      if (subMin > subSell) {
        showToast("error", "خطأ: الحد الأدنى لسعر التجزئة لا يمكن أن يكون أكبر من سعر بيع التجزئة");
        return;
      }
    }

    const productData = {
      name: formData.name,
      category: formData.category,
      quantity: Number(formData.quantity) || 0,
      wholesalePrice: Number(formData.wholesalePrice) || 0,
      retailPrice: Number(formData.retailPrice) || 0,
      minimumPrice: formData.minimumPrice === "" ? Number(formData.retailPrice) || 0 : Number(formData.minimumPrice),
      reorderLevel: Number(formData.reorderLevel) || 0,
      barcode: formData.barcode,
      expiryDate: formData.expiryDate,
      unit: formData.unit,
      subUnit: formData.subUnit,
      conversionFactor: formData.subUnit ? (Number(formData.conversionFactor) || 1) : 1,
      subUnitWholesalePrice: formData.subUnit ? (Number(formData.subUnitWholesalePrice) || 0) : null,
      subUnitRetailPrice: formData.subUnit ? (Number(formData.subUnitRetailPrice) || 0) : null,
      subUnitMinimumPrice: formData.subUnit ? (formData.subUnitMinimumPrice === "" ? (Number(formData.subUnitRetailPrice) || 0) : Number(formData.subUnitMinimumPrice)) : null,
    } as any;

    if (existingProduct) {
      updateProduct({ ...existingProduct, ...productData });
      showToast("success", "تم تحديث المنتج بنجاح");
      navigate("/products");
    } else {
      // Check quota limits
      const quotasStr = localStorage.getItem("qedar-license-quotas");
      if (quotasStr) {
        try {
          const quotas = JSON.parse(quotasStr);
          const maxProducts = quotas.maxProducts;
          if (maxProducts && state.products.length >= maxProducts) {
            showToast("error", `خطأ: تم تجاوز الحد الأقصى للمنتجات المسموح بها في باقتك الحالية وهو (${maxProducts} صنف). يرجى ترقية الاشتراك.`);
            return;
          }
        } catch (e) {
          console.warn("Failed to check product quota:", e);
        }
      }
      addProduct(productData);
      showToast("success", "تم الحفظ بنجاح!");
      setFormData(INITIAL_FORM_DATA);
    }
  };

  const handleGenerateBarcode = () => {
    const randomBarcode = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    setFormData((prev) => ({ ...prev, barcode: randomBarcode }));
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        

        {/* Main Form Container */}
        <div>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-3 pt-3 flex flex-row items-center gap-3">
              <Link to="/products" className="w-8 h-8 flex-shrink-0 flex items-center justify-center bg-white shadow-sm border border-slate-200 hover:bg-slate-50 rounded-full transition-colors text-slate-600" title="رجوع">
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <CardTitle className="text-base text-slate-800 mb-0">المعلومات الأساسية</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="qd-label">اسم المنتج *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="qd-input"
                    placeholder="أدخل اسم المنتج"
                  />
                </div>
                
                <div>
                  <label className="qd-label">التصنيف (اختياري)</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="qd-select"
                  >
                    <option value="">-- بدون تصنيف --</option>
                    {state.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="qd-label">تاريخ الصلاحية (اختياري)</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="qd-input"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="qd-label text-sm">الباركود</label>
                  <div className="flex items-stretch rounded-lg shadow-sm">
                    <input
                      type="text"
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      className="qd-input rounded-l-none text-left tracking-normal focus:z-10 text-sm h-10"
                      placeholder="رقم الباركود"
                      dir="ltr"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleGenerateBarcode}
                      className="whitespace-nowrap rounded-r-none border-r-0 hover:bg-slate-200 h-10 px-4 text-sm font-medium"
                    >
                      توليد عشوائي
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-3 pt-3">
              <CardTitle className="text-base text-slate-800">التسعير والمخزون</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="qd-label text-sm">الكمية *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.quantity}
                    onChange={(e) => handleNumberChange("quantity", e.target.value)}
                    onBlur={() => formData.quantity === "" && setFormData((prev) => ({ ...prev, quantity: 0 }))}
                    className="qd-input font-bold text-left text-sm h-10"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="qd-label text-sm">سعر الشراء *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.wholesalePrice}
                    onChange={(e) => handleNumberChange("wholesalePrice", e.target.value)}
                    onBlur={() => formData.wholesalePrice === "" && setFormData((prev) => ({ ...prev, wholesalePrice: 0 }))}
                    className="qd-input font-bold text-left text-sm h-10"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="qd-label text-sm">سعر البيع *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.retailPrice}
                    onChange={(e) => handleNumberChange("retailPrice", e.target.value)}
                    onBlur={() => formData.retailPrice === "" && setFormData((prev) => ({ ...prev, retailPrice: 0 }))}
                    className="qd-input font-bold text-left text-blue-600 dark:text-blue-400 text-sm h-10"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="qd-label text-sm">حد إعادة الطلب</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.reorderLevel}
                    onChange={(e) => handleNumberChange("reorderLevel", e.target.value)}
                    onBlur={() => formData.reorderLevel === "" && setFormData((prev) => ({ ...prev, reorderLevel: 10 }))}
                    className="qd-input text-left text-sm h-10"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="qd-label text-sm">الحد الأدنى لسعر البيع</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.minimumPrice}
                    onChange={(e) => handleNumberChange("minimumPrice", e.target.value)}
                    className="qd-input font-bold text-left text-orange-600 dark:text-orange-400 text-sm h-10"
                    placeholder="نفس سعر البيع"
                    dir="ltr"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-3 pt-3">
              <CardTitle className="text-base text-slate-800">إعدادات الوحدات والتجزئة</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="qd-label text-sm">الوحدة الأساسية (الكبرى) *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: كرتونة، علبة، دستة"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="qd-input text-sm h-10"
                  />
                </div>
                
                <div className="flex items-end">
                  <label className="flex items-center gap-3 cursor-pointer p-0 h-10 w-full hover:bg-slate-50 transition-colors bg-transparent border-0 group">
                    <input
                      type="checkbox"
                      checked={!!formData.subUnit}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            subUnit: "قطعة",
                            conversionFactor: 12,
                            subUnitWholesalePrice: "",
                            subUnitRetailPrice: "",
                            subUnitMinimumPrice: "",
                          });
                        } else {
                          setFormData({
                            ...formData,
                            subUnit: "",
                            conversionFactor: 1,
                            subUnitWholesalePrice: "",
                            subUnitRetailPrice: "",
                            subUnitMinimumPrice: "",
                          });
                        }
                      }}
                      className="w-5 h-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <span className="font-medium text-sm text-slate-700 group-hover:text-blue-700 transition-colors">تفعيل وحدة التجزئة (الصغرى)</span>
                  </label>
                </div>

                {formData.subUnit && (
                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-3 mt-1 bg-blue-50/40 rounded-lg">
                    <div>
                      <label className="block text-2xs font-semibold text-slate-500 mb-1">وحدة التجزئة *</label>
                      <input
                        type="text"
                        required
                        placeholder="قطعة"
                        value={formData.subUnit}
                        onChange={(e) => setFormData({ ...formData, subUnit: e.target.value })}
                        className="qd-input text-sm h-9"
                      />
                    </div>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-500 mb-1 truncate">
                        الـ {formData.unit || "وحدة"} = كم {formData.subUnit || "تجزئة"}؟ *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={formData.conversionFactor}
                        onChange={(e) => handleNumberChange("conversionFactor", e.target.value)}
                        onBlur={() => {
                          if (formData.conversionFactor === "" || Number(formData.conversionFactor) < 1) {
                            handleNumberChange("conversionFactor", "1");
                          }
                        }}
                        className="qd-input text-sm h-9 font-bold text-left"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-500 mb-1 truncate">شراء {formData.subUnit} *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        value={formData.subUnitWholesalePrice}
                        onChange={(e) => handleNumberChange("subUnitWholesalePrice", e.target.value)}
                        onBlur={() => formData.subUnitWholesalePrice === "" && setFormData((prev) => ({ ...prev, subUnitWholesalePrice: 0 }))}
                        className="qd-input text-sm h-9 font-bold text-left"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-500 mb-1 truncate">بيع {formData.subUnit} *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        value={formData.subUnitRetailPrice}
                        onChange={(e) => handleNumberChange("subUnitRetailPrice", e.target.value)}
                        onBlur={() => formData.subUnitRetailPrice === "" && setFormData((prev) => ({ ...prev, subUnitRetailPrice: 0 }))}
                        className="qd-input text-sm h-9 font-bold text-left text-blue-600"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-500 mb-1 truncate">أدنى {formData.subUnit}</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.subUnitMinimumPrice}
                        onChange={(e) => handleNumberChange("subUnitMinimumPrice", e.target.value)}
                        className="qd-input text-sm h-9 font-bold text-left text-orange-600"
                        placeholder="اختياري"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white/90 backdrop-blur-sm border-t border-slate-200 p-4 z-30 
                          flex items-center gap-3 justify-end shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]
                          sm:static sm:p-0 sm:border-t-0 sm:bg-transparent sm:shadow-none">
            <Link to="/products" className="flex-1 sm:flex-initial">
              <Button type="button" variant="outline" className="w-full sm:w-auto">
                إلغاء
              </Button>
            </Link>
            <Button type="submit" variant="primary" className="flex-1 sm:flex-initial shadow-md">
              {existingProduct ? "تحديث المنتج" : "إضافة المنتج"}
            </Button>
          </div>
        </form>
      </div>
    </div>
    </div>
  );
}


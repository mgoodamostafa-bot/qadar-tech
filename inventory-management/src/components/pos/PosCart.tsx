import React from "react";
import { ShoppingCartIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Product } from "../../data/types";

interface SaleItemData {
  productId: string;
  quantity: number | string;
  discount: number | string;
  isSubUnit?: boolean;
  selectedUnit?: string;
}

interface PosCartProps {
  items: SaleItemData[];
  products: Product[];
  updateItemUnit: (index: number, isSubUnit: boolean) => void;
  updateItemQuantity: (index: number, quantityStr: string) => void;
  updateItemDiscount: (index: number, discountStr: string) => void;
  removeItem: (index: number) => void;
  getProductPrice: (productId: string, isSubUnit?: boolean) => number;
  getProductName: (productId: string) => string;
  getItemMinimumPrice: (productId: string, isSubUnit?: boolean) => number;
  getItemWholesalePrice: (productId: string, isSubUnit?: boolean) => number;
}

export function PosCart({
  items,
  products,
  updateItemUnit,
  updateItemQuantity,
  updateItemDiscount,
  removeItem,
  getProductPrice,
  getProductName,
  getItemMinimumPrice,
  getItemWholesalePrice,
}: PosCartProps) {
  return (
    <div className="qd-card shadow-sm overflow-hidden flex flex-col min-h-[350px] p-0">
      <div className="bg-slate-50 dark:bg-slate-800/80 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">سلة المبيعات</h2>
        <span className="text-xs font-semibold bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300 px-2.5 py-1 rounded-full">
          {items.length} أصناف
        </span>
      </div>
      
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500">
          <ShoppingCartIcon className="w-16 h-16 mb-3 opacity-50 stroke-1" />
          <p className="text-base font-semibold">سلة المبيعات فارغة</p>
          <p className="text-sm mt-1">قم بمسح الباركود أو ابحث عن المنتجات لإضافتها للفاتورة</p>
        </div>
      ) : (
        <>
          {/* Mobile / Tablet cards view */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[500px]">
            {items.map((item, index) => {
              const product = products.find(p => p.id === item.productId);
              const retailPrice = getProductPrice(item.productId, item.isSubUnit);
              const discountVal = item.discount === "" ? 0 : Number(item.discount);
              const priceAfterDiscount = retailPrice * (1 - discountVal / 100);
              const minPrice = getItemMinimumPrice(item.productId, item.isSubUnit);
              const buyPrice = getItemWholesalePrice(item.productId, item.isSubUnit);
              
              return (
                <div key={index} className="p-4 flex flex-col gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200">{getProductName(item.productId)}</p>
                      <p className="text-xs text-slate-500 mt-0.5">السعر الأساسي: <span className="font-bold text-slate-700 dark:text-slate-300">{retailPrice} ج.م</span></p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-1.5 text-rose-500 bg-rose-50 dark:bg-rose-500/10 rounded-md"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  
                  {priceAfterDiscount < minPrice && (
                    <p className="text-2xs text-rose-500 font-bold bg-rose-50 dark:bg-rose-500/10 p-1 rounded">⚠️ أقل من الحد الأدنى للبيع</p>
                  )}
                  {priceAfterDiscount >= minPrice && priceAfterDiscount < buyPrice && (
                    <p className="text-2xs text-amber-600 font-bold bg-amber-50 dark:bg-amber-500/10 p-1 rounded">⚠️ بيع بخسارة (أقل من الشراء)</p>
                  )}
                  
                  <div className="flex flex-wrap items-end gap-3 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50">
                    {product?.subUnit && (
                      <div className="flex-1 min-w-[80px]">
                        <span className="text-2xs text-slate-500 mb-1 block">الوحدة</span>
                        <select
                          value={item.isSubUnit ? "sub" : "main"}
                          onChange={(e) => updateItemUnit(index, e.target.value === "sub")}
                          className="qd-select py-1 px-2 text-xs"
                        >
                          <option value="main">{product.unit || "قطعة"}</option>
                          <option value="sub">{product.subUnit}</option>
                        </select>
                      </div>
                    )}
                    <div className="flex-1 min-w-[70px]">
                      <span className="text-2xs text-slate-500 mb-1 block">الكمية</span>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity === "" ? "" : item.quantity}
                        onChange={(e) => updateItemQuantity(index, e.target.value)}
                        onBlur={() => { if (item.quantity === "" || Number(item.quantity) <= 0) updateItemQuantity(index, "1"); }}
                        className="qd-input py-1 px-2 text-xs text-center font-bold"
                      />
                    </div>
                    <div className="flex-1 min-w-[70px]">
                      <span className="text-2xs text-slate-500 mb-1 block">خصم %</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discount === "" ? "" : item.discount}
                        onChange={(e) => updateItemDiscount(index, e.target.value)}
                        onBlur={() => { if (item.discount === "") updateItemDiscount(index, "0"); }}
                        className="qd-input py-1 px-2 text-xs text-center font-bold"
                      />
                    </div>
                    <div className="w-full mt-1 flex justify-between items-center border-t border-slate-200 dark:border-slate-700 pt-2">
                      <span className="text-xs text-slate-500 font-medium">الإجمالي:</span>
                      <span className="font-bold text-cyan-600 dark:text-cyan-400">
                        {((retailPrice * (item.quantity === "" ? 0 : Number(item.quantity)) * (1 - (item.discount === "" ? 0 : Number(item.discount)) / 100))).toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table view */}
          <div className="hidden md:block overflow-x-auto max-h-[500px]">
            <table className="qd-table w-full text-right border-collapse">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 z-10 shadow-sm">
                <tr>
                  <th className="p-3 w-1/3">الصنف</th>
                  <th className="p-3 text-center">الوحدة</th>
                  <th className="p-3 text-center">سعر الوحدة</th>
                  <th className="p-3 text-center">الكمية</th>
                  <th className="p-3 text-center">خصم %</th>
                  <th className="p-3 text-left">الإجمالي</th>
                  <th className="p-3 text-center w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item, index) => {
                  const product = products.find(p => p.id === item.productId);
                  const retailPrice = getProductPrice(item.productId, item.isSubUnit);
                  const discountVal = item.discount === "" ? 0 : Number(item.discount);
                  const priceAfterDiscount = retailPrice * (1 - discountVal / 100);
                  const minPrice = getItemMinimumPrice(item.productId, item.isSubUnit);
                  const buyPrice = getItemWholesalePrice(item.productId, item.isSubUnit);
                  
                  return (
                    <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
                      <td className="p-3 align-top">
                        <div className="font-bold text-slate-800 dark:text-slate-200 text-sm">{getProductName(item.productId)}</div>
                        <div className="mt-1 space-y-0.5">
                          {priceAfterDiscount < minPrice && (
                            <div className="text-2xs text-rose-500 bg-rose-50 dark:bg-rose-500/10 inline-block px-1.5 py-0.5 rounded font-bold">⚠️ أقل من الحد الأدنى</div>
                          )}
                          {priceAfterDiscount >= minPrice && priceAfterDiscount < buyPrice && (
                            <div className="text-2xs text-amber-600 bg-amber-50 dark:bg-amber-500/10 inline-block px-1.5 py-0.5 rounded font-bold">⚠️ بيع بخسارة</div>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-center align-top">
                        {product?.subUnit ? (
                          <select
                            value={item.isSubUnit ? "sub" : "main"}
                            onChange={(e) => updateItemUnit(index, e.target.value === "sub")}
                            className="qd-select py-1.5 px-2 text-xs w-full text-center"
                          >
                            <option value="main">{product.unit || "قطعة"}</option>
                            <option value="sub">{product.subUnit}</option>
                          </select>
                        ) : (
                          <span className="text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">{product?.unit || "قطعة"}</span>
                        )}
                      </td>
                      <td className="p-3 text-center align-top font-semibold text-slate-600 dark:text-slate-300 text-sm mt-1">
                        {retailPrice} ج.م
                      </td>
                      <td className="p-3 text-center align-top">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity === "" ? "" : item.quantity}
                          onChange={(e) => updateItemQuantity(index, e.target.value)}
                          onBlur={() => { if (item.quantity === "" || Number(item.quantity) <= 0) updateItemQuantity(index, "1"); }}
                          className="qd-input py-1.5 px-2 text-sm text-center font-bold w-20 mx-auto"
                        />
                      </td>
                      <td className="p-3 text-center align-top">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount === "" ? "" : item.discount}
                          onChange={(e) => updateItemDiscount(index, e.target.value)}
                          onBlur={() => { if (item.discount === "") updateItemDiscount(index, "0"); }}
                          className="qd-input py-1.5 px-2 text-sm text-center font-bold w-16 mx-auto"
                        />
                      </td>
                      <td className="p-3 text-left align-top font-bold text-cyan-600 dark:text-cyan-400 text-sm mt-1">
                        {((retailPrice * (item.quantity === "" ? 0 : Number(item.quantity)) * (1 - (item.discount === "" ? 0 : Number(item.discount)) / 100))).toLocaleString()} ج.م
                      </td>
                      <td className="p-3 text-center align-top">
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors opacity-0 group-hover:opacity-100 mt-0.5"
                          title="حذف الصنف"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

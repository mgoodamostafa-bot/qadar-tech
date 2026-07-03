import React, { useState } from 'react';
import { ArrowsRightLeftIcon, PlusIcon, CheckIcon, XMarkIcon, MagnifyingGlassIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useApp } from '../context/AppContext';
import { StockTransfer } from '../types';
import { showToast } from '../components/Toast';

export default function StoreTransfers() {
  const { state, addStockTransfer, updateStockTransferStatus, deleteStockTransfer } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    fromStoreId: '',
    toStoreId: '',
    productId: '',
    quantity: 1,
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fromStoreId || !formData.toStoreId || !formData.productId) {
      showToast('error', 'يرجى إكمال جميع الحقول المطلوبة');
      return;
    }
    if (formData.fromStoreId === formData.toStoreId) {
      showToast('error', 'لا يمكن التحويل لنفس المخزن');
      return;
    }
    if (formData.quantity <= 0) {
      showToast('error', 'الكمية يجب أن تكون أكبر من صفر');
      return;
    }

    const product = state.products.find(p => p.id === formData.productId);
    const available = product?.storeBalances?.[formData.fromStoreId] || 0;
    
    if (available < formData.quantity) {
      showToast('error', `رصيد المخزن المحول منه لا يكفي (المتاح: ${available})`);
      return;
    }

    const fromStore = state.stores.find(s => s.id === formData.fromStoreId);
    const toStore = state.stores.find(s => s.id === formData.toStoreId);

    try {
      await addStockTransfer({
        fromStoreId: formData.fromStoreId,
        toStoreId: formData.toStoreId,
        productId: formData.productId,
        productName: product?.name || '',
        quantity: formData.quantity,
        date: new Date().toISOString(),
        status: 'pending',
        notes: formData.notes,
        createdBy: state.currentUser?.name || 'النظام'
      });
      showToast('success', 'تم إنشاء طلب التحويل بنجاح');
      setShowModal(false);
      setFormData({ fromStoreId: '', toStoreId: '', productId: '', quantity: 1, notes: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const filteredTransfers = state.stockTransfers.filter(t => 
    t.productName.includes(searchTerm) || 
    (t.notes && t.notes.includes(searchTerm))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-purple-500/10 p-2 rounded-xl">
            <ArrowsRightLeftIcon className="w-6 h-6 text-purple-500" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">التحويلات المخزنية</h1>
            <p className="text-sm text-slate-400">إدارة نقل البضائع بين المخازن الفروع</p>
          </div>
        </div>
        
        <div className="flex w-full sm:w-auto gap-3">
          <div className="relative flex-1 sm:w-64">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="بحث في التحويلات..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-10 py-2 bg-slate-800 border border-slate-700 text-white rounded-xl focus:ring-2 focus:ring-purple-500 outline-none"
            />
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-xl transition-all whitespace-nowrap"
          >
            <PlusIcon className="w-5 h-5" />
            <span className="hidden sm:inline">طلب تحويل</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-800/50 text-slate-300">
              <tr>
                <th className="p-4 font-semibold text-sm">التاريخ</th>
                <th className="p-4 font-semibold text-sm">من مخزن</th>
                <th className="p-4 font-semibold text-sm">إلى مخزن</th>
                <th className="p-4 font-semibold text-sm">المنتج</th>
                <th className="p-4 font-semibold text-sm">الكمية</th>
                <th className="p-4 font-semibold text-sm">الحالة</th>
                <th className="p-4 font-semibold text-sm">ملاحظات</th>
                <th className="p-4 font-semibold text-sm">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredTransfers.map((transfer) => {
                const fromStoreName = state.stores.find(s => s.id === transfer.fromStoreId)?.name || 'مجهول';
                const toStoreName = state.stores.find(s => s.id === transfer.toStoreId)?.name || 'مجهول';
                
                return (
                  <tr key={transfer.id} className="hover:bg-slate-800/20 transition-colors text-white">
                    <td className="p-4 text-sm text-slate-300">
                      {new Date(transfer.date).toLocaleString('ar-EG')}
                    </td>
                    <td className="p-4 text-sm text-amber-400 font-medium">
                      {fromStoreName}
                    </td>
                    <td className="p-4 text-sm text-emerald-400 font-medium">
                      {toStoreName}
                    </td>
                    <td className="p-4 text-sm font-bold">
                      {transfer.productName}
                    </td>
                    <td className="p-4 text-sm text-cyan-400 font-bold">
                      {transfer.quantity}
                    </td>
                    <td className="p-4">
                      {transfer.status === 'pending' && <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-xs font-bold border border-amber-500/20">معلق</span>}
                      {transfer.status === 'completed' && <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-bold border border-emerald-500/20">مكتمل</span>}
                      {transfer.status === 'cancelled' && <span className="px-3 py-1 bg-rose-500/10 text-rose-500 rounded-full text-xs font-bold border border-rose-500/20">ملغي</span>}
                    </td>
                    <td className="p-4 text-sm text-slate-400 max-w-[150px] truncate">
                      {transfer.notes || '-'}
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        {transfer.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateStockTransferStatus(transfer.id, 'completed')}
                              title="اعتماد واستلام"
                              className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded-lg transition-colors"
                            >
                              <CheckIcon className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => updateStockTransferStatus(transfer.id, 'cancelled')}
                              title="رفض / إلغاء"
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg transition-colors"
                            >
                              <XMarkIcon className="w-5 h-5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            if(window.confirm('تأكيد حذف سجل التحويل؟ (سيتم استرجاع الكميات إذا كان مكتملاً)')) {
                              deleteStockTransfer(transfer.id);
                            }
                          }}
                          className="p-1.5 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-lg transition-colors ml-2"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredTransfers.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    لا توجد تحويلات سابقة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-slate-800 shadow-2xl">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">إصدار طلب تحويل مخزني</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">من مخزن *</label>
                  <select
                    required
                    value={formData.fromStoreId}
                    onChange={(e) => setFormData({ ...formData, fromStoreId: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="">-- اختر --</option>
                    {state.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">إلى مخزن *</label>
                  <select
                    required
                    value={formData.toStoreId}
                    onChange={(e) => setFormData({ ...formData, toStoreId: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="">-- اختر --</option>
                    {state.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">المنتج المراد تحويله *</label>
                <select
                  required
                  value={formData.productId}
                  onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  <option value="">-- اختر المنتج --</option>
                  {state.products.map(p => {
                    const available = formData.fromStoreId ? (p.storeBalances?.[formData.fromStoreId] || 0) : p.quantity;
                    return (
                      <option key={p.id} value={p.id} disabled={available <= 0}>
                        {p.name} (متاح: {available})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">الكمية المحولة *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">ملاحظات (اختياري)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none h-24 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl transition-all font-bold shadow-lg shadow-purple-500/20"
                >
                  إرسال الطلب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

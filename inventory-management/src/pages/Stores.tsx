import React, { useState } from 'react';
import { PlusIcon, BuildingStorefrontIcon, TrashIcon, PencilIcon } from '@heroicons/react/24/outline';
import { useApp } from '../context/AppContext';
import { Store } from '../types';
import { showToast } from '../components/Toast';

export default function Stores() {
  const { state, addStore, updateStore, deleteStore } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    managerId: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      showToast('error', 'يرجى إدخال اسم المخزن');
      return;
    }

    try {
      if (editingStore) {
        await updateStore({
          ...editingStore,
          ...formData
        });
        showToast('success', 'تم تحديث بيانات المخزن بنجاح');
      } else {
        await addStore(formData);
        showToast('success', 'تم إضافة المخزن بنجاح');
      }
      setShowModal(false);
      setEditingStore(null);
      setFormData({ name: '', address: '', managerId: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (store: Store) => {
    if (store.isMain) {
      showToast('error', 'لا يمكن حذف المخزن الرئيسي');
      return;
    }
    
    // Check if store has inventory
    const hasInventory = state.products.some(p => (p.storeBalances?.[store.id] || 0) > 0);
    if (hasInventory) {
      showToast('error', 'لا يمكن حذف مخزن يحتوي على بضائع، قم بتحويلها أولاً');
      return;
    }

    if (window.confirm('هل أنت متأكد من حذف هذا المخزن؟')) {
      try {
        await deleteStore(store.id);
        showToast('success', 'تم الحذف بنجاح');
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 p-2 rounded-xl">
            <BuildingStorefrontIcon className="w-6 h-6 text-cyan-500" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">إدارة المخازن</h1>
            <p className="text-sm text-slate-400">إضافة وتعديل مخازن الشركة</p>
          </div>
        </div>
        <button
          onClick={() => {
            setEditingStore(null);
            setFormData({ name: '', address: '', managerId: '' });
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl transition-all"
        >
          <PlusIcon className="w-5 h-5" />
          <span>إضافة مخزن</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.stores.map((store) => (
          <div key={store.id} className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm relative overflow-hidden group">
            {store.isMain && (
              <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-500 to-emerald-400 text-white text-xs font-bold px-3 py-1 rounded-bl-xl shadow-md">
                الرئيسي
              </div>
            )}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${store.isMain ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
                  <BuildingStorefrontIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{store.name}</h3>
                  <p className="text-sm text-slate-400">{store.address || 'بدون عنوان'}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setEditingStore(store);
                  setFormData({ name: store.name, address: store.address || '', managerId: store.managerId || '' });
                  setShowModal(true);
                }}
                className="p-2 bg-slate-800 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-400 rounded-lg transition-colors"
              >
                <PencilIcon className="w-5 h-5" />
              </button>
              {!store.isMain && (
                <button
                  onClick={() => handleDelete(store)}
                  className="p-2 bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 rounded-lg transition-colors"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-800 shadow-2xl">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">
                {editingStore ? 'تعديل بيانات المخزن' : 'إضافة مخزن جديد'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">اسم المخزن *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                  placeholder="مثال: مخزن الدقي"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">العنوان</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">أمين المخزن</label>
                <select
                  value={formData.managerId}
                  onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">-- اختر المستخدم --</option>
                  {state.users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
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
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl transition-all font-bold shadow-lg shadow-cyan-500/20"
                >
                  {editingStore ? 'حفظ التعديلات' : 'إضافة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

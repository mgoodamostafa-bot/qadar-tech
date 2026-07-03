import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  MagnifyingGlassIcon, 
  ShoppingCartIcon, 
  CubeIcon, 
  UsersIcon, 
  ChartBarIcon, 
  ArrowRightIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const navigate = useNavigate();
  const { state } = useApp();

  // Handle Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Data sources for search
  interface SearchResultItem {
    id: string;
    type: string;
    name: string;
    url: string;
    icon: React.ComponentType<{ className?: string }>;
    subtitle?: string;
  }

  const routes: SearchResultItem[] = [
    { id: 'r1', type: 'صفحة', name: 'نقطة البيع (فاتورة جديدة)', url: '/sales/new', icon: ShoppingCartIcon },
    { id: 'r2', type: 'صفحة', name: 'المنتجات والمخزون', url: '/products', icon: CubeIcon },
    { id: 'r3', type: 'صفحة', name: 'إضافة منتج جديد', url: '/products/new', icon: CubeIcon },
    { id: 'r4', type: 'صفحة', name: 'العملاء', url: '/customers', icon: UsersIcon },
    { id: 'r5', type: 'صفحة', name: 'لوحة التحكم', url: '/', icon: ChartBarIcon },
    { id: 'r6', type: 'صفحة', name: 'الإعدادات', url: '/settings', icon: Cog6ToothIcon },
  ];

  const productResults: SearchResultItem[] = state.products.map(p => ({
    id: `p_${p.id}`,
    type: 'منتج',
    name: p.name,
    subtitle: `الكمية: ${p.quantity} | السعر: ${p.retailPrice}`,
    url: `/products/edit/${p.id}`,
    icon: CubeIcon
  }));

  const customerResults: SearchResultItem[] = state.customers.map(c => ({
    id: `c_${c.id}`,
    type: 'عميل',
    name: c.name,
    subtitle: c.phone || 'بدون رقم',
    url: `/customers/edit/${c.id}`,
    icon: UsersIcon
  }));

  const allResults = [...routes, ...productResults, ...customerResults];
  
  const filteredResults = query === '' 
    ? routes 
    : allResults.filter(item => 
        item.name.toLowerCase().includes(query.toLowerCase()) || 
        (item.subtitle && item.subtitle.toLowerCase().includes(query.toLowerCase()))
      ).slice(0, 10); // Limit to 10 results for performance

  // Handle keyboard navigation inside the palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredResults[selectedIndex]) {
        handleSelect(filteredResults[selectedIndex].url);
      }
    }
  };

  const handleSelect = (url: string) => {
    navigate(url);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] sm:pt-[15vh] px-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={() => setIsOpen(false)}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden ring-1 ring-slate-200" dir="rtl">
        {/* Search Input */}
        <div className="flex items-center px-4 py-4 border-b border-slate-100">
          <MagnifyingGlassIcon className="w-6 h-6 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent border-0 px-4 text-lg text-slate-800 placeholder-slate-400 focus:ring-0 focus:outline-none"
            placeholder="ابحث عن صفحة، منتج، أو عميل..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 bg-slate-100 rounded text-xs font-mono text-slate-500">
            <span>ESC</span>
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto overscroll-contain py-2">
          {filteredResults.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-slate-500 text-sm">لم يتم العثور على نتائج لـ "{query}"</p>
            </div>
          ) : (
            <ul className="px-2 space-y-1">
              {filteredResults.map((result, index) => {
                const Icon = result.icon;
                const isSelected = index === selectedIndex;
                
                return (
                  <li key={result.id}>
                    <button
                      onClick={() => handleSelect(result.url)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors text-right
                        ${isSelected ? 'bg-purple-50 text-purple-700' : 'text-slate-700 hover:bg-slate-50'}
                      `}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-500'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`font-semibold truncate ${isSelected ? 'text-purple-900' : 'text-slate-800'}`}>
                            {result.name}
                          </p>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${isSelected ? 'bg-purple-200 text-purple-800' : 'bg-slate-200 text-slate-600'}`}>
                            {result.type}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className={`text-sm truncate mt-0.5 ${isSelected ? 'text-purple-600' : 'text-slate-500'}`}>
                            {result.subtitle}
                          </p>
                        )}
                      </div>
                      
                      {isSelected && (
                        <ArrowRightIcon className="w-5 h-5 shrink-0 animate-pulse text-purple-500" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        
        {/* Footer */}
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm">↑↓</kbd> للتنقل
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm">↵</kbd> للاختيار
            </span>
          </div>
          <div className="font-semibold text-slate-400 tracking-wider">
            QEDAR SYSTEM
          </div>
        </div>
      </div>
    </div>
  );
}

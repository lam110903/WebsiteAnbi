"use client"
import { Search as SearchIcon, ChevronDown, Monitor } from 'lucide-react';
import type { ReactElement } from 'react';
import { useState } from 'react';

type Field = { _id: string; name: string };

function Search({ fields, onFieldChange, onSearch }: { fields?: Field[]; onFieldChange?: (fieldId: string) => void; onSearch?: (q: string) => void }): ReactElement {
    const [q, setQ] = useState('');
    const handleChange = (v: string) => {
        setQ(v);
        onSearch?.(v);
    };

    const submit = (e?: React.FormEvent) => {
        e?.preventDefault();
        onSearch?.(q);
    };

    return (
        <div className="max-w-7xl w-full mx-auto p-4">
            {/* Wrapper chính với viền bo tròn cực đại và shadow mềm mại */}
            <div className="relative flex flex-col md:flex-row items-center bg-white rounded-2xl md:rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 p-1.5 transition-all focus-within:shadow-[0_8px_30px_rgb(0,0,0,0.08)] focus-within:border-orange-200">
                {/* Phần 1: Input tìm kiếm */}
                <div className="relative flex-1 w-full">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 md:hidden">
                        <SearchIcon size={18} />
                    </span>
                    <form onSubmit={submit}>
                        <input
                            type="text"
                            value={q}
                            onChange={e => handleChange(e.target.value)}
                            placeholder="Bạn đang tìm phần mềm gì?"
                            className="w-full pl-10 md:pl-5 pr-4 py-3 bg-transparent text-sm text-gray-600 outline-none placeholder:text-gray-400 placeholder:font-medium"
                        />
                    </form>
                </div>
                <div className="relative w-full md:w-auto flex items-center group">
                    <div className="pl-4 text-orange-500 group-hover:scale-110 transition-transform">
                        <Monitor size={18} />
                    </div>
                    <select
                        aria-label="Chọn lĩnh vực phần mềm"
                        onChange={e => onFieldChange ? onFieldChange(e.target.value || 'all') : undefined}
                        className="w-full md:w-[160px] py-3 pl-3 pr-8 bg-transparent text-sm font-bold text-gray-700 outline-none cursor-pointer appearance-none"
                    >
                        <option value="">Tất cả lĩnh vực</option>
                        {fields?.map(f => <option key={f._id} value={f._id}>{f.name}</option>)}
                    </select>
                    <span className="pointer-events-none absolute right-3 text-gray-400">
                        <ChevronDown size={14} strokeWidth={3} />
                    </span>
                    {/* Đường kẻ ngăn cách (chỉ hiện trên desktop) */}
                    <div className="hidden md:block h-8 w-[1px] bg-gray-100 ml-2"></div>
                </div>
                {/* Phần 2: Nút bấm Tìm kiếm */}
                <button
                    className="
                        w-full md:w-auto
                        flex items-center justify-center gap-2
                        px-8 py-3 md:py-3.5
                        bg-gradient-to-r from-orange-500 to-orange-600
                        text-white text-sm font-bold
                        rounded-xl md:rounded-full
                        hover:from-orange-600 hover:to-orange-700
                        active:scale-95
                        transition-all duration-200
                        shadow-[0_4px_14px_0_rgba(255,118,20,0.39)]
                    "
                >
                    <SearchIcon size={18} strokeWidth={2.5} />
                    <span className="md:inline">Tìm kiếm</span>
                </button>
            </div>
        </div>
    );
}

export default Search;
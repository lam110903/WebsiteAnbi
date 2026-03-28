'use client';

interface JobsListFiltersProps {
    filterStatus: 'all' | 'active' | 'expired' | 'draft';
    sortBy: 'newest' | 'views' | 'applications';
    onFilterChange: (status: 'all' | 'active' | 'expired' | 'draft') => void;
    onSortChange: (sort: 'newest' | 'views' | 'applications') => void;
    showFilters: boolean;
}

export default function JobsListFilters({
    filterStatus,
    sortBy,
    onFilterChange,
    onSortChange,
    showFilters
}: JobsListFiltersProps) {
    if (!showFilters) return null;

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Lọc theo trạng thái</label>
                <select
                    value={filterStatus}
                    onChange={(e) => onFilterChange(e.target.value as 'all' | 'active' | 'expired' | 'draft')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition hover:border-slate-300 focus:border-orange-500"
                >
                    <option value="all">Tất cả</option>
                    <option value="active">Đang hoạt động</option>
                    <option value="draft">Nháp</option>
                    <option value="expired">Hết hạn</option>
                </select>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Sắp xếp theo</label>
                <select
                    value={sortBy}
                    onChange={(e) => onSortChange(e.target.value as 'newest' | 'views' | 'applications')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition hover:border-slate-300 focus:border-orange-500"
                >
                    <option value="newest">Mới nhất</option>
                    <option value="views">Lượt xem</option>
                    <option value="applications">Ứng tuyển</option>
                </select>
            </div>
        </div>
    );
}

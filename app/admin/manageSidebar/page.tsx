'use client'
import React, { useEffect, useState } from 'react';
import LinkSidebar from '../components/manageSidebar/Linksidebar';
import IconPage from '../components/manageSidebar/Icon';

function ManageSidebar() {
    const [showSlidebar, setShowSlidebar] = useState<boolean>(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch('/api/admin/settings/slidebarhandle');
                const data = await res.json();
                if (!cancelled && data && data.success) {
                    setShowSlidebar(!!data.value);
                }
            } catch (e) {
                setShowSlidebar(true);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const handleToggle = async (checked: boolean) => {
        // persist to server, then update localStorage and notify other tabs
        try {
            const res = await fetch('/api/admin/settings/slidebarhandle', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ value: checked }),
            });
            console.log('ManageSidebar: PUT response', res.status);
        } catch (e) {
            console.error('ManageSidebar: PUT failed', e);
        }

        // Notify other components in same window
        window.dispatchEvent(new CustomEvent('slidebarhandle:visibility-changed', { detail: checked }));
        // Broadcast to other tabs/windows
        try {
            const bc = new BroadcastChannel('slidebarhandle');
            console.log('ManageSidebar: broadcasting', checked);
            bc.postMessage(checked);
            bc.close();
        } catch (err) {
            console.error('ManageSidebar: BroadcastChannel failed', err);
        }
        setShowSlidebar(checked);
    };

    return (
        <div className="p-4 bg-white rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Quản lý Sidebar</h2>
            <div className="flex items-center gap-3">
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={showSlidebar}
                        onChange={e => handleToggle(e.target.checked)}
                        className="h-4 w-4"
                    />
                    <span className="text-sm">Hiển thị Slidebarhandle trên trang chính</span>
                </label>
            </div>
            <p className="mt-3 text-sm text-gray-500">Thay đổi này lưu trên server và đồng bộ qua BroadcastChannel giữa các tab.</p>
            <div className='p-4 bg-white rounded-lg shadow-md'>
                <LinkSidebar />
                <IconPage />
            </div>
            {/* <IconPage /> */}
        </div>
    );

}

export default ManageSidebar;
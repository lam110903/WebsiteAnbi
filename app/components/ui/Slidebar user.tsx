"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import {
    FaUser,
    FaShoppingCart,
    FaCreditCard,
    FaUserFriends,
    FaComments,
    FaHeart,
    FaShareAlt
} from 'react-icons/fa';

interface MenuItem {
    id: string;
    icon: React.ReactNode;
    label: string;
    href: string;
}

const menuItems: MenuItem[] = [
    {
        id: 'account',
        icon: <FaUser className="w-5 h-5" />,
        label: 'Tài khoản',
        href: '/user/account'
    },
    {
        id: 'orders',
        icon: <FaShoppingCart className="w-5 h-5" />,
        label: 'Lịch sử đơn hàng',
        href: '/user/orders'
    },
    {
        id: 'transactions',
        icon: <FaCreditCard className="w-5 h-5" />,
        label: 'Lịch sử giao dịch',
        href: '/user/transactions'
    },
    // {
    //     id: 'security',
    //     icon: <FaUserFriends className="w-5 h-5" />,
    //     label: 'Mật khẩu và bảo mật',
    //     href: '/user/security'
    // },
    // {
    //     id: 'comments',
    //     icon: <FaComments className="w-5 h-5" />,
    //     label: 'Bình luận của tôi',
    //     href: '/user/comments'
    // },
    {
        id: 'favorites',
        icon: <FaHeart className="w-5 h-5" />,
        label: 'Sản phẩm yêu thích',
        href: '/user/favorites'
    },
    // {
    //     id: 'referral',
    //     icon: <FaShareAlt className="w-5 h-5" />,
    //     label: 'Giới thiệu bạn bè',
    //     href: '/user/referral'
    // }
];

interface SidebarUserProps {
    activeItem?: string;
}

export default function SidebarUser({ activeItem = 'account' }: SidebarUserProps) {
    const [active, setActive] = useState(activeItem);

    return (
        <>
            {/* Mobile: Horizontal icon bar */}
            <div className="lg:hidden rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
                <nav className="flex items-stretch justify-around">
                    {menuItems.map((item) => {
                        const isActive = active === item.id;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                onClick={() => setActive(item.id)}
                                title={item.label}
                                className="relative flex flex-1 flex-col items-center gap-1 py-3"
                            >
                                <span
                                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-200 ${isActive ? 'bg-orange-50 text-orange-600' : 'text-stone-400'
                                        }`}
                                >
                                    {item.icon}
                                </span>
                                <span
                                    className={`h-1 w-1 rounded-full transition-colors duration-200 ${isActive ? 'bg-orange-500' : 'bg-transparent'
                                        }`}
                                />
                            </Link>
                        );
                    })}
                </nav>
            </div>

            {/* Desktop: Vertical sidebar - sticks in place while scrolling, stays in document flow */}
            <div className="hidden lg:block w-56 shrink-0 self-start rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden sticky top-22 max-h-[calc(100vh-7rem)]">
                <nav className="p-2.5 space-y-0.5">
                    {menuItems.map((item) => {
                        const isActive = active === item.id;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                onClick={() => setActive(item.id)}
                                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200 ${isActive
                                        ? 'bg-gradient-to-r from-orange-50 to-amber-50 text-orange-600 font-semibold'
                                        : 'text-stone-500 hover:bg-stone-50 hover:text-stone-800 font-medium'
                                    }`}
                            >
                                <span
                                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-200 ${isActive ? 'bg-white text-orange-500 shadow-sm' : 'text-stone-400 group-hover:text-stone-600'
                                        }`}
                                >
                                    {item.icon}
                                </span>
                                <span>{item.label}</span>
                                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-orange-500" />}
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </>
    );
}
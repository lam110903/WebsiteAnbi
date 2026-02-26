'use client'
import React from 'react';
import dynamic from 'next/dynamic';

const OrderStatistical = dynamic(() => import('../components/statistical/oder'), { ssr: false });

function StatisticalPage() {
    return (
        <div>
            <OrderStatistical />
        </div>
    );
}

export default StatisticalPage;
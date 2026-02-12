'use client';
import React from 'react';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';

function SMMPanelPage() {
    return (
        <>
            <Header />
            <main className="min-h-screen">
                <h1 className="text-3xl font-bold text-center my-8">SMM Panel Page</h1>
                {/* Add your SMM Panel content here */}
            </main>
            <Footer />
        </>
    );
}

export default SMMPanelPage;
'use client';
import React, { useEffect, useState } from "react";
import HeaderMMO from "../components/ui/forum/HeaderMMO";
import NotifiMMO from "../components/ui/forum/NotifiMMO";
function ShopMMOPage() {
    return (
        <div className="p-4">
            <NotifiMMO />
            <HeaderMMO />
            <h1 className="text-2xl font-bold mb-4">Shop MMO</h1>
            <p>Đây là trang Shop MMO. Nội dung sẽ được cập nhật sau.</p>
        </div>
    );
}
export default ShopMMOPage;
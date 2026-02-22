"use client";
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";

interface WishlistContextProps {
    wishlist: string[];
    setWishlist: (ids: string[]) => void;
    refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextProps | undefined>(undefined);

export const useWishlist = () => {
    const ctx = useContext(WishlistContext);
    if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
    return ctx;
};

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
    const [wishlist, setWishlist] = useState<string[]>([]);

    // Fetch wishlist from server
    const refreshWishlist = async () => {
        try {
            const { getAuth } = await import("firebase/auth");
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) {
                setWishlist([]);
                return;
            }
            const idToken = await user.getIdToken();
            const res = await fetch("/api/favorites/list", {
                headers: { Authorization: `Bearer ${idToken}` },
            });
            if (res.ok) {
                const data = await res.json();
                // each favorite may include wishlistKey and productId
                type FavoriteEntry = {
                    _id?: string;
                    productId?: string;
                    wishlistKey?: string;
                    product?: { _id?: string } | null;
                };

                const list = Array.isArray(data.favorites)
                    ? data.favorites.map((f: FavoriteEntry) => f.wishlistKey || f.productId || (f.product && f.product._id) || f._id || '')
                    : [];
                setWishlist(list.filter(Boolean));
            } else {
                setWishlist([]);
            }
        } catch {
            setWishlist([]);
        }
    };

    useEffect(() => {
        let unsubscribe: (() => void) | undefined;
        (async () => {
            const { getApps, initializeApp } = await import("firebase/app");
            const { getAuth } = await import("firebase/auth");
            const firebaseConfig = {
                apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
                authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
                appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
            };
            if (getApps().length === 0) {
                initializeApp(firebaseConfig);
            }
            const auth = getAuth();
            unsubscribe = onAuthStateChanged(auth, (user) => {
                if (user) refreshWishlist();
                else setWishlist([]);
            });
        })();
        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, []);

    return (
        <WishlistContext.Provider value={{ wishlist, setWishlist, refreshWishlist }}>
            {children}
        </WishlistContext.Provider>
    );
};

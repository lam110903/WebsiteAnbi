"use client";

import { useEffect } from "react";

export default function ViewTracker() {
    useEffect(() => {
        try {
            navigator.sendBeacon?.("/api/view", new Blob([], { type: "application/json" }));
        } catch {
            fetch("/api/view", { method: "POST", keepalive: true }).catch(() => undefined);
        }
    }, []);

    return null;
}

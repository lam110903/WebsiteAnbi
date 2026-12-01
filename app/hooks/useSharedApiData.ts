import useSWR from 'swr';

async function fetchJson<T>(url: string): Promise<T> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed for ${url} (HTTP ${response.status})`);
    return response.json();
}

export function useSharedApiData<T>(url: string | null) {
    return useSWR<T>(url, fetchJson, {
        dedupingInterval: 60_000,
        refreshWhenHidden: false,
        onError: (error, key) => console.error(`Shared API request failed for ${key}:`, error),
    });
}

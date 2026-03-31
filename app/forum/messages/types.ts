export interface ChatUser {
    id: string;
    name: string;
    avatar?: string;
    photoURL?: string;
    unread?: number;
}

export interface Message {
    from: string;
    to: string;
    content: string;
    id?: string;
    timestamp: number;
    read?: boolean;
    repliedTo?: { id?: string; from?: string; content?: string; timestamp?: number };
    revoked?: boolean;
    revokedAt?: number;
}

export type UserProfileResponse = { profile?: { displayName?: string; photoURL?: string } } | null;

export type PartnerRaw = string | { id: string; displayName?: string; photoURL?: string };

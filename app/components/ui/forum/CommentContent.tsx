'use client';

import React from 'react';

const URL_PATTERN = /(https?:\/\/[^\s<]+)/gi;
const IMAGE_PATTERN = /\.(?:avif|gif|jpe?g|png|webp)(?:\?.*)?$/i;

const trimUrl = (value: string) => {
    const trailingCharacters = /[.,!?;:)\]}]+$/;
    const match = value.match(trailingCharacters);
    return {
        url: value.replace(trailingCharacters, ''),
        trailingText: match?.[0] || '',
    };
};

interface CommentContentProps {
    content: string;
    className?: string;
}

export default function CommentContent({ content, className = '' }: CommentContentProps) {
    const parts = content.split(URL_PATTERN);

    return (
        <div className={`whitespace-pre-wrap wrap-break-word ${className}`}>
            {parts.map((part, index) => {
                if (!/^https?:\/\//i.test(part)) {
                    return <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>;
                }

                const { url, trailingText } = trimUrl(part);
                if (IMAGE_PATTERN.test(url)) {
                    return (
                        <React.Fragment key={`${url}-${index}`}>
                            <a href={url} target="_blank" rel="noopener noreferrer" className="text-orange-600 underline hover:text-orange-700">
                                {url}
                            </a>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={url}
                                alt="Hình ảnh từ bình luận"
                                className="mt-2 max-h-64 max-w-full rounded-lg border border-orange-200 object-contain"
                                loading="lazy"
                            />
                            {trailingText}
                        </React.Fragment>
                    );
                }

                return (
                    <React.Fragment key={`${url}-${index}`}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-orange-600 underline hover:text-orange-700">
                            {url}
                        </a>
                        {trailingText}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
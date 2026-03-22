"use client";
import React, { useEffect, useRef } from 'react';

type Props = {
    value?: string;
    onChange?: (html: string) => void;
};

export default function RichTextEditor({ value = '', onChange }: Props) {
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (ref.current && value !== ref.current.innerHTML) {
            ref.current.innerHTML = value || '';
        }
    }, [value]);

    const exec = (cmd: string, val?: string) => {
        // use legacy execCommand for simple formatting (works well enough for admin UI)
        document.execCommand('styleWithCSS', undefined, 'true');
        document.execCommand(cmd, false, val);
        notifyChange();
    };

    const notifyChange = () => {
        if (!ref.current) return;
        onChange?.(ref.current.innerHTML);
    };

    const insertHTMLAtSelection = (html: string) => {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) {
            // append
            if (ref.current) ref.current.insertAdjacentHTML('beforeend', html);
            notifyChange();
            return;
        }
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const el = document.createElement('div');
        el.innerHTML = html;
        const frag = document.createDocumentFragment();
        let node: ChildNode | null;
        while ((node = el.firstChild)) frag.appendChild(node);
        range.insertNode(frag);
        // move cursor after inserted node
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        notifyChange();
    };

    const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
        const items = Array.from(e.clipboardData.items || []);
        if (!items.length) return;
        // check for image items
        const imageItems = items.filter(i => i.type.startsWith('image'));
        if (imageItems.length) {
            e.preventDefault();
            imageItems.forEach(item => {
                const file = item.getAsFile();
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const data = reader.result as string;
                        // insert image tag
                        insertHTMLAtSelection(`<img src="${data}" alt="pasted-image" style="max-width:100%;height:auto;"/>`);
                    };
                    reader.readAsDataURL(file);
                }
            });
            return;
        }
        // let plain text / html paste through, but notify change after a small timeout
        setTimeout(() => notifyChange(), 20);
    };

    const onFileInput = (f?: File) => {
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            const data = reader.result as string;
            insertHTMLAtSelection(`<img src="${data}" alt="uploaded-image" style="max-width:100%;height:auto;"/>`);
        };
        reader.readAsDataURL(f);
    };

    return (
        <div>
            <div className="flex gap-2 mb-2 items-center">
                <button type="button" onClick={() => exec('bold')} className="px-2 py-1 rounded border">B</button>
                <button type="button" onClick={() => exec('italic')} className="px-2 py-1 rounded border">I</button>
                <button type="button" onClick={() => exec('underline')} className="px-2 py-1 rounded border">U</button>
                <select aria-label="Chọn font chữ" onChange={e => exec('fontName', e.target.value)} defaultValue="Arial" className="border rounded px-2 py-1">
                    <option>Inter</option>
                    <option>Arial</option>
                    <option>Times New Roman</option>
                    <option>Georgia</option>
                </select>
                <select aria-label="Chọn cỡ chữ" onChange={e => {
                    const sz = e.target.value;
                    // insert span with style for selected text
                    const sel = window.getSelection();
                    if (!sel || sel.rangeCount === 0) return;
                    const range = sel.getRangeAt(0);
                    const selectedHtml = range.cloneContents();
                    const container = document.createElement('span');
                    container.style.fontSize = sz;
                    container.appendChild(selectedHtml);
                    range.deleteContents();
                    range.insertNode(container);
                    notifyChange();
                }} defaultValue="14px" className="border rounded px-2 py-1">
                    <option value="12px">12px</option>
                    <option value="14px">14px</option>
                    <option value="16px">16px</option>
                    <option value="18px">18px</option>
                    <option value="20px">20px</option>
                </select>
                <label className="ml-2 cursor-pointer border rounded px-2 py-1 bg-white">
                    Ảnh
                    <input type="file" accept="image/*" onChange={e => onFileInput(e.target.files?.[0])} className="hidden" />
                </label>
            </div>

            <div
                ref={ref}
                onInput={notifyChange}
                onBlur={notifyChange}
                onPaste={onPaste}
                contentEditable
                suppressContentEditableWarning
                className="min-h-[160px] bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none"
            />
        </div>
    );
}

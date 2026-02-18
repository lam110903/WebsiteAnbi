'use client';
import { useState, useEffect, FormEvent, ChangeEvent } from 'react';

interface Notify { _id: string; text: string; createdAt?: string; }

function NotifyMMO() {
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [notifies, setNotifies] = useState<Notify[]>([]);
    const [editId, setEditId] = useState<string | null>(null);
    const [editText, setEditText] = useState('');
    const [editLoading, setEditLoading] = useState(false);

    // Lấy danh sách thông báo
    const fetchNotifies = async (): Promise<void> => {
        try {
            const res = await fetch('/api/admin/notify-mmo');
            if (res.ok) {
                const data = await res.json();
                setNotifies(Array.isArray(data.data) ? data.data : []);
            }
        } catch { }
    };

    useEffect(() => {
        fetchNotifies();
    }, []);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        try {
            const res = await fetch('/api/admin/notify-mmo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text }),
            });
            if (res.ok) {
                setMessage('Đã lưu thông báo thành công!');
                setText('');
                fetchNotifies();
            } else {
                const data = await res.json();
                setMessage('Lỗi: ' + (data.error || 'Không thể lưu thông báo.'));
            }
        } catch (err) {
            setMessage('Lỗi kết nối server.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Bạn chắc chắn muốn xóa thông báo này?')) return;
        try {
            const res = await fetch(`/api/admin/notify-mmo?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                setMessage('Đã xóa thông báo!');
                fetchNotifies();
            } else {
                setMessage('Lỗi xóa thông báo.');
            }
        } catch {
            setMessage('Lỗi kết nối server.');
        }
    };

    const handleEdit = (notify: Notify) => {
        setEditId(notify._id);
        setEditText(notify.text);
    };

    const handleEditSave = async () => {
        setEditLoading(true);
        try {
            const res = await fetch(`/api/admin/notify-mmo?id=${editId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: editText }),
            });
            if (res.ok) {
                setMessage('Đã cập nhật thông báo!');
                setEditId(null);
                setEditText('');
                fetchNotifies();
            } else {
                setMessage('Lỗi cập nhật thông báo.');
            }
        } catch (error) {
            setMessage('Lỗi kết nối server.');
        } finally {
            setEditLoading(false);
        }
    };

    return (
        <div className="p-4 max-w-xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">Tạo thông báo MMO</h1>
            <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
                <input
                    type="text"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="Nhập nội dung thông báo..."
                    className="flex-1 px-3 py-2 border rounded-lg"
                    required
                />
                <button
                    type="submit"
                    disabled={loading || !text.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-400"
                >
                    {loading ? 'Đang lưu...' : 'Lưu'}
                </button>
            </form>
            {message && <div className="mt-2 text-sm text-blue-700">{message}</div>}
            <div className="mt-6">
                <h2 className="text-lg font-semibold mb-2">Danh sách thông báo</h2>
                {notifies.length === 0 && <div className="text-gray-500">Chưa có thông báo nào.</div>}
                <ul className="space-y-2">
                    {notifies.map((notify) => (
                        <li key={notify._id} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded">
                            {editId === notify._id ? (
                                <>
                                    <input
                                        value={editText}
                                        onChange={(e: ChangeEvent<HTMLInputElement>) => setEditText(e.target.value)}
                                        className="flex-1 px-2 py-1 border rounded"
                                    />
                                    <button
                                        onClick={handleEditSave}
                                        disabled={editLoading || !editText.trim()}
                                        className="px-2 py-1 bg-green-600 text-white rounded disabled:bg-gray-400"
                                    >Lưu</button>
                                    <button
                                        onClick={() => { setEditId(null); setEditText(''); }}
                                        className="px-2 py-1 bg-gray-300 rounded"
                                    >Hủy</button>
                                </>
                            ) : (
                                <>
                                    <span className="flex-1">{notify.text}</span>
                                    <button
                                        onClick={() => handleEdit(notify)}
                                        className="px-2 py-1 bg-yellow-500 text-white rounded"
                                    >Sửa</button>
                                    <button
                                        onClick={() => handleDelete(notify._id)}
                                        className="px-2 py-1 bg-red-600 text-white rounded"
                                    >Xóa</button>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
export default NotifyMMO;
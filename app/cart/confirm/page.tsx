"use client";
import Header from "../../components/layout/Header";
import Image from 'next/image';
import { useEffect, useState, ChangeEvent } from 'react';

interface Ward {
    code: number;
    name: string;
}
interface District {
    code: number;
    name: string;
    wards?: Ward[];
}
interface Province {
    code: number;
    name: string;
    districts?: District[];
}
// Sử dụng API động, không dùng file districts.json
import useFirebaseAuth from "../../hooks/useFirebaseAuth";

interface CartItem {
    _id: string;
    name: string;
    image?: string;
    subImages?: string[];
    quantity: number;
    price: number;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    versions?: (string | { name: string; image?: string; _id?: string })[];
    colors?: (string | { color: string; image?: string; colorCode?: string })[];
}

function ConfirmPage() {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [total, setTotal] = useState(0);
    const { user } = useFirebaseAuth();
    const [form, setForm] = useState({
        name: '',
        phone: '',
        city: '',
        district: '',
        ward: '',
        address: '',
        delivery: 'home',
        email: '',
        note: ''
    });
    const [provinceOptions, setProvinceOptions] = useState<Province[]>([]);
    const [districtOptions, setDistrictOptions] = useState<District[]>([]);
    const [wardOptions, setWardOptions] = useState<Ward[]>([]);

    // Validation states
    const [nameError, setNameError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [addressError, setAddressError] = useState('');
    const [cityError, setCityError] = useState('');
    const [districtError, setDistrictError] = useState('');
    const [wardError, setWardError] = useState('');

    // Validation functions
    const isValidName = (name: string) => {
        // Only letters, spaces, Vietnamese chars, no numbers or special chars
        return /^[a-zA-ZÀ-ỹ\s]+$/.test(name.trim());
    };
    const isValidPhone = (phone: string) => {
        // Starts with 0 or +84, then 9-10 digits
        return /^(0|\+84)[0-9]{9,10}$/.test(phone.trim());
    };

    // Validate on change
    const validateField = (name: string, value: string) => {
        if (name === 'name') {
            if (!value.trim()) setNameError('Tên không được để trống');
            else if (!isValidName(value)) setNameError('Tên không hợp lệ, không chứa số hoặc ký tự đặc biệt');
            else setNameError('');
        }
        if (name === 'phone') {
            if (!value.trim()) setPhoneError('Số điện thoại không được để trống');
            else if (!isValidPhone(value)) setPhoneError('Số điện thoại phải bắt đầu bằng 0 hoặc +84 và đủ số');
            else setPhoneError('');
        }
        if (name === 'address') {
            if (!value.trim()) setAddressError('Địa chỉ không được để trống');
            else if (value.trim().length < 8) setAddressError('Địa chỉ phải từ 8 ký tự trở lên');
            else setAddressError('');
        }
        if (name === 'city') {
            if (!value.trim()) setCityError('Vui lòng chọn tỉnh/thành phố');
            else setCityError('');
            // Reset district and ward if city changes
            if (value.trim()) {
                setDistrictError('');
                setWardError('');
            }
        }
        if (name === 'district') {
            if (!form.city.trim()) {
                setDistrictError('Vui lòng chọn tỉnh/thành phố trước');
            } else if (!value.trim()) {
                setDistrictError('Vui lòng chọn quận/huyện');
            } else {
                setDistrictError('');
            }
            // Reset ward if district changes
            if (value.trim()) {
                setWardError('');
            }
        }
        if (name === 'ward') {
            if (!form.district.trim()) {
                setWardError('Vui lòng chọn quận/huyện trước');
            } else if (!value.trim()) {
                setWardError('Vui lòng chọn phường/xã');
            } else {
                setWardError('');
            }
        }
    };

    useEffect(() => {
        // Load form from localStorage if exists
        const saved = localStorage.getItem('checkoutForm');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Reset note to empty (don't load old notes)
                parsed.note = '';
                setForm(parsed);
            } catch { }
        }
    }, []);
    useEffect(() => {
        if (user) {
            setForm((prev: typeof form) => {
                const updated = { ...prev, email: user.email || '' };
                localStorage.setItem('checkoutForm', JSON.stringify(updated));
                return updated;
            });
        }
    }, [user]);

    // Lấy danh sách tỉnh/thành phố
    useEffect(() => {
        fetch('https://provinces.open-api.vn/api/p/')
            .then(res => res.json())
            .then(data => setProvinceOptions(data));
    }, []);

    // Load districts khi form.city thay đổi hoặc khi component mount
    useEffect(() => {
        if (form.city && provinceOptions.length > 0) {
            const province = provinceOptions.find((p) => p.name === form.city);
            if (province) {
                fetch(`https://provinces.open-api.vn/api/p/${province.code}?depth=2`)
                    .then(res => res.json())
                    .then(data => {
                        setDistrictOptions(data.districts || []);
                    });
            }
        } else {
            setDistrictOptions([]);
        }
    }, [form.city, provinceOptions]);

    // Load wards khi form.district thay đổi hoặc khi component mount
    useEffect(() => {
        if (form.district && districtOptions.length > 0) {
            const district = districtOptions.find((d) => d.name === form.district);
            if (district) {
                fetch(`https://provinces.open-api.vn/api/d/${district.code}?depth=2`)
                    .then(res => res.json())
                    .then(data => {
                        setWardOptions(data.wards || []);
                    });
            }
        } else {
            setWardOptions([]);
        }
    }, [form.district, districtOptions]);

    useEffect(() => {
        // Lấy danh sách sản phẩm đã chọn từ localStorage hoặc query string (fallback)
        const selectedProducts: CartItem[] = [];

        // Cách 1: Từ localStorage (ưu tiên)
        const savedProducts = typeof window !== 'undefined' ? localStorage.getItem('selectedCartProducts') : null;
        if (savedProducts) {
            try {
                const products = JSON.parse(savedProducts);
                if (Array.isArray(products) && products.length > 0) {
                    setCart(products);
                    setTotal(products.reduce((acc, item) => acc + item.price * item.quantity, 0));
                    return;
                }
            } catch { }
        }

        // Cách 2: Từ query string (fallback cho tương thích cũ)
        const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const selected = searchParams ? searchParams.get('selected') : null;
        const selectedIds = selected ? selected.split(',') : [];

        if (!user || selectedIds.length === 0) {
            setCart([]);
            setTotal(0);
            return;
        }

        // Fetch giỏ hàng từ API và lọc theo selectedIds
        const fetchCart = async () => {
            try {
                const token = await user.getIdToken();
                const res = await fetch('/api/cart', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                const allItems: CartItem[] = data.cart || [];
                const filtered = allItems.filter(item => selectedIds.includes(item._id));
                setCart(filtered);
                setTotal(filtered.reduce((acc, item) => acc + item.price * item.quantity, 0));
            } catch {
                setCart([]);
                setTotal(0);
            }
        };
        fetchCart();
    }, [user]); // Đảm bảo dependency luôn là mảng cố định

    const handleChange = async (
        e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        setForm((prev: typeof form) => {
            const updated = { ...prev, [name]: value };
            localStorage.setItem('checkoutForm', JSON.stringify(updated));
            return updated;
        });
        validateField(name, value);
        if (name === 'city') {
            setForm((prev: typeof form) => {
                const updated = { ...prev, city: value, district: '', ward: '' };
                localStorage.setItem('checkoutForm', JSON.stringify(updated));
                return updated;
            });
            setDistrictOptions([]);
            setWardOptions([]);
            if (value) {
                const province = provinceOptions.find((p) => p.name === value);
                if (province) {
                    const res = await fetch(`https://provinces.open-api.vn/api/p/${province.code}?depth=2`);
                    const data = await res.json();
                    setDistrictOptions(data.districts || []);
                }
            }
        }
        if (name === 'district') {
            setForm((prev: typeof form) => {
                const updated = { ...prev, district: value, ward: '' };
                localStorage.setItem('checkoutForm', JSON.stringify(updated));
                return updated;
            });
            setWardOptions([]);
            if (value) {
                const district = districtOptions.find((d) => d.name === value);
                if (district) {
                    const res = await fetch(`https://provinces.open-api.vn/api/d/${district.code}?depth=2`);
                    const data = await res.json();
                    setWardOptions(data.wards || []);
                }
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
            <Header />
            {/* Progress steps (full width) */}
            <div className="w-full px-6">
                <div className="flex items-center gap-6">
                    <div className="flex flex-col items-center text-center cursor-pointer group" onClick={() => window.location.href = '/cart'}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-lg font-bold group-hover:bg-orange-500 group-hover:text-white transition">1</div>
                        <div className="mt-2 text-sm text-gray-500 group-hover:text-orange-600 transition font-medium">Giỏ hàng</div>
                    </div>
                    <div className="flex-1 h-0.5 bg-gray-200" />
                    <div className="flex flex-col items-center text-center">
                        <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">●</div>
                        <div className="mt-2 text-xs text-orange-600">Xác Nhận</div>
                    </div>
                    <div className="flex-1 h-0.5 bg-gray-200" />
                    <div className="flex flex-col items-center text-center">
                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center">3</div>
                        <div className="mt-2 text-xs text-gray-500">Thanh toán</div>
                    </div>
                </div>
            </div>
            <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-xl p-6 md:p-10 mt-6 mb-12 border border-gray-100">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b pb-4 mb-6 gap-2">
                    <span className="font-extrabold text-xl md:text-2xl text-red-600">Xác nhận đơn hàng</span>
                    <span className="text-gray-400 font-semibold text-base">Bước 2/3: Thông tin nhận hàng</span>
                </div>
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Form nhận hàng */}
                    <div className="flex-1 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                        <div className="font-bold text-lg mb-3 text-gray-800">Thông tin khách hàng</div>
                        <div className="space-y-3">
                            <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="Email nhận đơn hàng" className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none" disabled={!!user?.email} />
                            <div className="text-xs text-gray-500">(*) Hóa đơn VAT sẽ được gửi qua email này</div>
                            <div className="flex gap-4 mt-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" name="delivery" value="home" checked={form.delivery === 'home'} onChange={handleChange} />
                                    Giao hàng tận nơi
                                </label>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col">
                                    <input name="name" value={form.name} onChange={handleChange} placeholder="Tên người nhận" className="border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none" />
                                    {nameError && <span className="text-xs text-red-500 mt-1">{nameError}</span>}
                                </div>
                                <div className="flex flex-col">
                                    <input name="phone" value={form.phone} onChange={handleChange} placeholder="SĐT người nhận" className="border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none" />
                                    {phoneError && <span className="text-xs text-red-500 mt-1">{phoneError}</span>}
                                </div>
                            </div>
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium text-gray-700 mb-2">Tỉnh/Thành phố</label>
                                    <select name="city" value={form.city} onChange={handleChange} className="border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-orange-400 outline-none w-full">
                                        <option value="">-- Chọn tỉnh/thành phố --</option>
                                        {provinceOptions.map((p) => (
                                            <option key={p.code} value={p.name}>{p.name}</option>
                                        ))}
                                    </select>
                                    {cityError && <span className="text-xs text-red-500 mt-1">{cityError}</span>}
                                </div>
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium text-gray-700 mb-2">Quận/Huyện</label>
                                    <select name="district" value={form.district} onChange={handleChange} className="border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-orange-400 outline-none w-full" disabled={!form.city}>
                                        <option value="">-- Chọn quận/huyện --</option>
                                        {districtOptions.map((d) => (
                                            <option key={d.code} value={d.name}>{d.name}</option>
                                        ))}
                                    </select>
                                    {districtError && <span className="text-xs text-red-500 mt-1">{districtError}</span>}
                                </div>
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium text-gray-700 mb-2">Phường/Xã</label>
                                    <select name="ward" value={form.ward} onChange={handleChange} className="border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-orange-400 outline-none w-full" disabled={!form.district}>
                                        <option value="">Chọn phường/xã</option>
                                        {wardOptions.map((w) => (
                                            <option key={w.code} value={w.name}>{w.name}</option>
                                        ))}
                                    </select>
                                    {wardError && <span className="text-xs text-red-500 mt-1">{wardError}</span>}
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <input name="address" value={form.address} onChange={handleChange} placeholder="Số nhà, tên đường..." className="border border-gray-200 rounded-lg px-4 py-2 w-full focus:ring-2 focus:ring-orange-400 outline-none" />
                                {addressError && <span className="text-xs text-red-500 mt-1">{addressError}</span>}
                                {!form.address.trim() && <span className="text-xs text-red-500 mt-1">⚠️ Địa chỉ không được để trống - Vui lòng nhập số nhà, tên đường</span>}
                            </div>
                        </div>
                        <div className="flex flex-col mt-4">
                            <textarea
                                name="note"
                                value={form.note}
                                onChange={handleChange}
                                placeholder="Ghi chú cho đơn hàng (nếu có)"
                                className="border border-gray-200 rounded-lg px-4 py-2 w-full focus:ring-2 focus:ring-orange-400 outline-none min-h-[60px] resize-y"
                            />
                        </div>
                    </div>
                    {/* Sản phẩm đã chọn */}
                    <div className="flex-1 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                        <div className="font-bold text-lg mb-3 text-gray-800">Sản phẩm đã chọn</div>
                        <div className="space-y-4">
                            {cart.length === 0 && <div className="text-gray-500 italic">Không có sản phẩm nào , Vui lòng đăng nhập để thêm sản phẩm !</div>}
                            {cart.map((item, idx) => (
                                <div key={idx} className="flex items-center gap-4 p-3 rounded-lg border border-gray-100 shadow-sm bg-gray-50">
                                    <Image src={item.selectedColorImage || item.selectedVersionImage || item.image || '/images/default.png'} alt={item.name} width={56} height={56} className="rounded-lg object-contain border border-gray-200 bg-white" />
                                    <div className="flex-1">
                                        <div className="font-semibold text-base text-gray-800 mb-1 line-clamp-2">{item.name}</div>
                                        {(item.selectedVersion || item.selectedColor || item.selectedColorCode) && (
                                            <div className="text-xs text-gray-500 mb-1 space-y-0.5">
                                                {item.selectedVersion && <div>Phiên bản: <span className="font-semibold text-gray-700">{item.selectedVersion}</span></div>}
                                                {(item.selectedColorCode || item.selectedColor) && <div>Màu sắc: <span className="font-semibold text-gray-700">{item.selectedColorCode || item.selectedColor}</span></div>}
                                            </div>
                                        )}
                                        <div className="text-xs text-gray-500">Số lượng: <span className="font-bold text-gray-700">{item.quantity}</span></div>
                                    </div>
                                    <div className="text-right min-w-[100px]">
                                        <div className="text-red-600 font-bold text-lg">{typeof item.price === 'number' ? item.price.toLocaleString('vi-VN') : '0'}đ</div>
                                        {item.originalPrice && typeof item.originalPrice === 'number' && item.originalPrice > (item.price ?? 0) && (
                                            <div className="text-xs text-gray-400 line-through">{item.originalPrice.toLocaleString('vi-VN')}đ</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="flex items-center justify-between bg-white border-t border-gray-100 pt-4 mt-6 rounded-b-lg">
                    <span className="font-semibold text-base text-gray-700">Tổng tiền tạm tính:</span>
                    <span className="text-red-600 font-bold text-2xl">{total.toLocaleString('vi-VN')}đ</span>
                </div>
                <button
                    className="w-full mt-10 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold py-3 rounded-xl text-lg shadow-lg transition hover:from-orange-600 hover:to-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={
                        cart.length === 0 ||
                        !form.name.trim() ||
                        !form.phone.trim() ||
                        !form.city.trim() ||
                        !form.district.trim() ||
                        !form.ward.trim() ||
                        !form.address.trim() ||
                        !!nameError ||
                        !!phoneError ||
                        !!cityError ||
                        !!districtError ||
                        !!wardError ||
                        !!addressError
                    }
                    onClick={() => {
                        if (
                            cart.length > 0 &&
                            form.name.trim() &&
                            form.phone.trim() &&
                            form.city.trim() &&
                            form.district.trim() &&
                            form.ward.trim() &&
                            form.address.trim() &&
                            !nameError &&
                            !phoneError &&
                            !cityError &&
                            !districtError &&
                            !wardError &&
                            !addressError
                        ) {
                            // Lưu thông tin đơn hàng và sản phẩm vào localStorage
                            localStorage.setItem('checkoutInfo', JSON.stringify({ form, cart }));
                            window.location.href = '/cart/pay';
                        }
                    }}
                >
                    Tiếp tục
                </button>
            </div>
        </div>
    );
}
export default ConfirmPage;
// ...existing code...


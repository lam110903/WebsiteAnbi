"use client";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import Image from 'next/image';
import { useRouter } from 'next/navigation';
// no hooks needed here yet

function Cart() {
    const router = useRouter();
    return <div>
        <Header />

        {/* Centered container */}
        <main className="flex items-center justify-center py-12 px-4">
            <div className="w-full max-w-7xl">

                {/* Progress steps (full width) */}
                <div className="mb-8">
                    <div className="w-full flex items-center justify-center">
                        <div className="w-full px-6">
                            <div className="flex items-center gap-6">
                                <div className="flex flex-col items-center text-center">
                                    <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">●</div>
                                    <div className="mt-2 text-xs text-orange-600">Giỏ hàng</div>
                                </div>

                                <div className="flex-1 h-0.5 bg-gray-200" />

                                <div className="flex flex-col items-center text-center">
                                    <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center">2</div>
                                    <div className="mt-2 text-xs text-gray-500">Xác nhận</div>
                                </div>

                                <div className="flex-1 h-0.5 bg-gray-200" />

                                <div className="flex flex-col items-center text-center">
                                    <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center">3</div>
                                    <div className="mt-2 text-xs text-gray-500">Thanh toán</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center">
                    <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-3">Giỏ hàng của bạn</h1>
                    <p className="text-gray-600 mb-6">Hiện tại giỏ hàng đang trống. Hãy thêm sản phẩm để tiến hành thanh toán nha !!!</p>

                    <div className="flex justify-center mb-6">
                        <Image
                            src="https://res.cloudinary.com/dbrqeq09u/image/upload/v1766306625/meo_hrblj4.png"
                            alt="Empty Cart"
                            width={224}
                            height={224}
                            className="object-contain rounded-lg"
                        />
                    </div>
                </div>
            </div>
        </main>
        <main className="flex items-center justify-center py-2 px-4">
            <div className="w-full max-w-7xl -mt-10">
                <div className="w-full -mx-4 sm:-mx-6 lg:-mx-8 overflow-visible">
                    <div className="bg-white/90 backdrop-blur-sm rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 flex items-center px-4 sm:px-6 lg:px-8">
                        <button
                            type="button"
                            onClick={() => router.push('/topup')}
                            aria-label="Xem phương thức thanh toán"
                            className="w-full flex items-center gap-3 sm:gap-6 md:gap-8 justify-center lg:justify-start pl-0 lg:pl-4 flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible scrollbar-hide"
                        >
                            <div className="flex items-center gap-3 lg:gap-5 whitespace-nowrap">
                                <Image src="https://cdn.divineshop.vn/static/b77a2122717d76696bd2b87d7125fd47.svg" alt="MoMo" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                <Image src="https://cdn.divineshop.vn/static/72a3a36fc7c66085b3f442940ba45fde.svg" alt="VNPAY" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                <Image src="https://cdn.divineshop.vn/static/464c7c79044dea88e86adf0e1b9c064c.svg" alt="VISA" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                <Image src="https://cdn.divineshop.vn/static/ddb866eb1214c914ea62417879046b99.svg" alt="Mastercard" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                            </div>
                            <span className="text-xs sm:text-sm text-gray-700 ml-2 hidden md:inline">và nhiều hình thức thanh toán khác</span>
                        </button>
                    </div>
                </div>
            </div>

        </main>
        {/* */}
        <Footer />
    </div>;
}
export default Cart;
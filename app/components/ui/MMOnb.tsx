'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import slugify from '@/lib/slugify'

interface Product {
    _id?: string
    name: string
    sellingPrice: number
    originalPrice: number
    images?: string[]
    isOutstanding?: boolean
    inventory?: number
}

export default function MMOnb() {
    const router = useRouter()
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [activeIndex, setActiveIndex] = useState(0)
    const [atStart, setAtStart] = useState(true)
    const [atEnd, setAtEnd] = useState(false)
    const productsScrollerRef = useRef<HTMLDivElement>(null)
    const isAutoScrolling = useRef(false)
    const isHoveringRef = useRef(false)
    const isTouchingRef = useRef(false)

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const response = await fetch('/api/admin/products-mmo')
                if (!response.ok) throw new Error('Failed to fetch products')

                const data = await response.json()
                const outstandingProducts = Array.isArray(data.data)
                    ? data.data.filter((product: Product) => product.isOutstanding === true)
                    : []
                setProducts(outstandingProducts)
            } catch (error) {
                console.error('Error fetching outstanding products:', error)
            } finally {
                setLoading(false)
            }
        }

        loadProducts()
    }, [])

    useEffect(() => {
        if (products.length < 2) return

        const intervalId = window.setInterval(() => {
            if (isHoveringRef.current || isTouchingRef.current) return

            const scroller = productsScrollerRef.current
            const firstCard = scroller?.firstElementChild as HTMLElement | null
            if (!scroller || !firstCard) return

            const cardStep = firstCard.offsetWidth + 20
            const loopPoint = scroller.scrollWidth / 2

            isAutoScrolling.current = true
            if (scroller.scrollLeft + cardStep >= loopPoint) {
                scroller.scrollTo({ left: 0, behavior: 'auto' })
            } else {
                scroller.scrollBy({ left: cardStep, behavior: 'smooth' })
            }
        }, 1800)

        return () => window.clearInterval(intervalId)
    }, [products.length])

    const handleScroll = useCallback(() => {
        const scroller = productsScrollerRef.current
        const firstCard = scroller?.firstElementChild as HTMLElement | null
        if (!scroller || !firstCard || products.length === 0) return

        const cardStep = firstCard.offsetWidth + 20
        const rawIndex = Math.round(scroller.scrollLeft / cardStep)
        setActiveIndex(rawIndex % products.length)
        setAtStart(scroller.scrollLeft < 8)
        setAtEnd(scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 8)
    }, [products.length])

    const carouselProducts = products.length > 1 ? [...products, ...products] : products

    if (!loading && products.length === 0) return null

    const scrollProducts = (direction: 'left' | 'right') => {
        productsScrollerRef.current?.scrollBy({
            left: (direction === 'right' ? 1 : -1) * productsScrollerRef.current.clientWidth * 0.9,
            behavior: 'smooth',
        })
    }

    const goToIndex = (index: number) => {
        const scroller = productsScrollerRef.current
        const firstCard = scroller?.firstElementChild as HTMLElement | null
        if (!scroller || !firstCard) return
        const cardStep = firstCard.offsetWidth + 20
        scroller.scrollTo({ left: index * cardStep, behavior: 'smooth' })
    }

    return (
        <section className="relative overflow-hidden bg-[#fff7ed] py-16 text-slate-900">
            {/* Ambient drifting glow field — the one deliberate motion moment for the section */}
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-orange-300/30 blur-[90px] animate-drift-slow" />
                <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-amber-200/40 blur-[100px] animate-drift-slower" />
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(255,247,237,0.6))]" />
            </div>

            <div className="relative mx-auto max-w-7xl px-4">
                <div className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="mb-2 inline-flex items-center gap-1.5 text-orange-600">
                            <Flame size={16} className="fill-orange-500 text-orange-500" aria-hidden="true" />
                            <span className="text-sm font-semibold">Đang được săn đón</span>
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                            Sản phẩm số nổi bật
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            Những lựa chọn được khách hàng quan tâm nhiều nhất trong hôm nay.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.push('/product/san-pham-so')}
                        className="group relative w-fit overflow-hidden rounded-full border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-orange-700 shadow-sm transition-all duration-300 hover:border-orange-300 hover:shadow-md hover:shadow-orange-900/10"
                    >
                        <span className="relative z-10 flex items-center gap-1.5">
                            Xem tất cả sản phẩm
                            <ChevronRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-orange-50 to-amber-50 transition-transform duration-300 group-hover:translate-x-0" />
                    </button>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {[1, 2, 3, 4].map((item) => (
                            <div key={item} className="relative h-80 overflow-hidden rounded-2xl bg-white/80">
                                <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-orange-100/80 to-transparent" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => scrollProducts('left')}
                            aria-label="Xem sản phẩm trước"
                            disabled={atStart}
                            className="absolute -left-3 top-[38%] z-10 -translate-y-1/2 rounded-full border border-orange-200/80 bg-white/90 p-2.5 text-orange-700 shadow-lg shadow-orange-900/10 backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-orange-300 hover:bg-white disabled:pointer-events-none disabled:opacity-0 sm:-left-5"
                        >
                            <ChevronLeft size={22} aria-hidden="true" />
                        </button>

                        <div
                            ref={productsScrollerRef}
                            onScroll={handleScroll}
                            onMouseEnter={() => {
                                isHoveringRef.current = true
                            }}
                            onMouseLeave={() => {
                                isHoveringRef.current = false
                            }}
                            onTouchStart={() => {
                                isTouchingRef.current = true
                            }}
                            onTouchEnd={() => {
                                isTouchingRef.current = false
                            }}
                            onTouchCancel={() => {
                                isTouchingRef.current = false
                            }}
                            className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                            {carouselProducts.map((product, index) => {
                                const image = product.images?.[0] || '/images/placeholder.jpg'
                                const hasDiscount = product.originalPrice > product.sellingPrice
                                const discountPercent = hasDiscount
                                    ? Math.round(100 - (product.sellingPrice / product.originalPrice) * 100)
                                    : 0

                                return (
                                    <button
                                        key={`${product._id || product.name}-${index}`}
                                        type="button"
                                        onClick={() => router.push(`/product/san-pham-so/${slugify(product.name)}`)}
                                        style={{ animationDelay: `${(index % products.length) * 70}ms` }}
                                        className="group relative min-w-0 shrink-0 basis-[85%] snap-start animate-card-in overflow-hidden rounded-2xl border border-orange-100 bg-white text-left opacity-0 shadow-lg shadow-orange-900/5 transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-orange-300/80 hover:shadow-2xl hover:shadow-orange-900/15 sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3.75rem)/4)]"
                                    >
                                        <div className="relative aspect-4/3 overflow-hidden bg-gradient-to-br from-orange-50 to-amber-50">
                                            <Image
                                                src={image}
                                                alt={product.name}
                                                fill
                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                                className="object-contain p-3 transition-transform duration-500 ease-out group-hover:scale-108"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm shadow-orange-900/20">
                                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                                                Nổi bật
                                            </span>

                                            {hasDiscount && (
                                                <span className="absolute right-3 top-3 rounded-full bg-slate-900/85 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                                                    -{discountPercent}%
                                                </span>
                                            )}
                                        </div>

                                        <div className="p-4">
                                            <h3 className="line-clamp-2 min-h-12 text-base font-semibold leading-6 text-slate-900 transition-colors duration-300 group-hover:text-orange-700">
                                                {product.name}
                                            </h3>
                                            <div className="mt-3 flex flex-wrap items-baseline gap-2">
                                                <span className="text-lg font-bold text-orange-600">
                                                    {product.sellingPrice.toLocaleString('vi-VN')} đ
                                                </span>
                                                {hasDiscount && (
                                                    <span className="text-xs text-slate-400 line-through">
                                                        {product.originalPrice.toLocaleString('vi-VN')} đ
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-orange-400 to-amber-400 transition-transform duration-500 ease-out group-hover:scale-x-100" />
                                    </button>
                                )
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => scrollProducts('right')}
                            aria-label="Xem sản phẩm tiếp theo"
                            disabled={atEnd}
                            className="absolute -right-3 top-[38%] z-10 -translate-y-1/2 rounded-full border border-orange-200/80 bg-white/90 p-2.5 text-orange-700 shadow-lg shadow-orange-900/10 backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-orange-300 hover:bg-white disabled:pointer-events-none disabled:opacity-0 sm:-right-5"
                        >
                            <ChevronRight size={22} aria-hidden="true" />
                        </button>

                        {products.length > 1 && (
                            <div className="mt-5 flex items-center justify-center gap-1.5">
                                {products.map((_, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => goToIndex(index)}
                                        aria-label={`Đi tới sản phẩm ${index + 1}`}
                                        className={`h-1.5 rounded-full transition-all duration-300 ${index === activeIndex
                                            ? 'w-6 bg-orange-500'
                                            : 'w-1.5 bg-orange-200 hover:bg-orange-300'
                                            }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <style jsx>{`
                @keyframes drift-slow {
                    0%, 100% { transform: translate(0, 0); }
                    50% { transform: translate(30px, 20px); }
                }
                @keyframes drift-slower {
                    0%, 100% { transform: translate(0, 0); }
                    50% { transform: translate(-25px, -15px); }
                }
                @keyframes shimmer {
                    100% { transform: translateX(100%); }
                }
                @keyframes card-in {
                    from { opacity: 0; transform: translateY(14px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-drift-slow { animation: drift-slow 12s ease-in-out infinite; }
                .animate-drift-slower { animation: drift-slower 15s ease-in-out infinite; }
                .animate-shimmer { animation: shimmer 1.6s ease-in-out infinite; }
                .animate-card-in { animation: card-in 0.5s ease-out forwards; }
                .group-hover\\:scale-108:hover, .group:hover .group-hover\\:scale-108 { transform: scale(1.08); }

                @media (prefers-reduced-motion: reduce) {
                    .animate-drift-slow, .animate-drift-slower, .animate-shimmer, .animate-card-in {
                        animation: none;
                        opacity: 1;
                        transform: none;
                    }
                }
            `}</style>
        </section>
    )
}
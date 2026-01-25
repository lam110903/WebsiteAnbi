import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/app/lib/mongodb'
import Topup from '@/lib/models/topup'
import User from '@/lib/models/webUser'

export async function POST(req: NextRequest) {
  await dbConnect()
  const { orderCode, userId, amount, status = 'pending' } = await req.json()
  if (!orderCode || !userId || !amount) {
    return NextResponse.json({ error: 'Missing orderCode, userId, or amount' }, { status: 400 })
  }
  // Đảm bảo amount là số hợp lệ
  const validAmount = Number(amount) || 0
  // Log thông tin tạo đơn nạp
  console.log('API create-topup:', { orderCode, userId, amount: validAmount, status })
  const topup = await Topup.create({ orderCode, userId, amount: validAmount, status })
  let user = null
  if (status === 'success') {
    user = await User.findOne({ uid: userId })
    if (user) {
      const dcoin = Math.floor(validAmount / 1000)
      user.balance = (user.balance || 0) + validAmount
      user.points = (user.points || 0) + dcoin
      user.totalRecharged = (user.totalRecharged || 0) + validAmount
      try {
        await user.save()
      } catch (err) {
        console.error('Lỗi khi lưu user:', err)
        return NextResponse.json({ error: 'Lỗi khi lưu user', detail: err }, { status: 500 })
      }
    } else {
      console.error('Không tìm thấy user với uid:', userId)
      return NextResponse.json({ error: 'Không tìm thấy user', userId }, { status: 404 })
    }
  }
  return NextResponse.json({ 
    message: 'Tạo đơn nạp thành công', 
    topup, 
    user, 
    amount: validAmount
  })
}

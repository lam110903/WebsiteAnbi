export interface TopupStatusEmailData {
  email: string;
  amount: number;
  serial: string;
  code: string;
  status: string;
  createdAt?: string;
}

import nodemailer from 'nodemailer';

export async function sendTopupStatusEmail(data: TopupStatusEmailData): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('Gmail SMTP not configured. Skipping topup status email.');
    return;
  }
  try {
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: gmailPass,
      },
    });
    const statusText = data.status === 'success' ? 'Nạp thành công' : data.status === 'failed' ? 'Thẻ lỗi' : 'Chờ xử lý';
    const soTienNhan = Math.round(Number(data.amount) * 0.7);
    const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;background:#fff;border-radius:8px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#10b981 0%,#3b82f6 100%);color:#fff;padding:32px 24px;text-align:center;">
          <h1>Thông báo trạng thái thẻ nạp</h1>
        </div>
        <div style="padding:32px 24px;">
          <p>Kính chào quý khách,</p>
          <p>Thẻ Viettel của bạn đã được xử lý với trạng thái: <b>${statusText}</b></p>
          <ul>
            <li><b>Mệnh giá:</b> ${Number(data.amount).toLocaleString('vi-VN')}đ</li>
            <li><b>Số tiền nhận:</b> ${soTienNhan.toLocaleString('vi-VN')}đ</li>
            <li><b>Mã serial:</b> ${data.serial}</li>
            <li><b>Mã thẻ:</b> ${data.code}</li>
            <li><b>Ngày gửi:</b> ${data.createdAt ? new Date(data.createdAt).toLocaleString('vi-VN') : ''}</li>
          </ul>
          <p>Cảm ơn bạn đã sử dụng dịch vụ!</p>
        </div>
        <div style="background:#f8fafc;color:#64748b;text-align:center;padding:16px;font-size:13px;">Đây là email tự động từ hệ thống Anbi.</div>
      </div>
    `;
    const textContent = `Thông báo trạng thái thẻ nạp\n\nMệnh giá: ${Number(data.amount).toLocaleString('vi-VN')}đ\nSố tiền nhận: ${soTienNhan.toLocaleString('vi-VN')}đ\nSerial: ${data.serial}\nMã thẻ: ${data.code}\nTrạng thái: ${statusText}\nNgày gửi: ${data.createdAt ? new Date(data.createdAt).toLocaleString('vi-VN') : ''}`;
    await transporter.sendMail({
      from: `Anbi Topup <${process.env.GMAIL_USER}>`,
      to: data.email,
      subject: `Thông báo trạng thái thẻ nạp: ${statusText}`,
      text: textContent,
      html: htmlContent,
    });
    console.log(`✅ Topup status email sent to ${data.email}`);
  } catch (error) {
    console.error('❌ Error sending topup status email:', error);
  }
}

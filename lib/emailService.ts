import nodemailer from 'nodemailer';
import { getPaymentMethodLabel } from './paymentMethodUtils';

interface WebConsultationEmailData {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    packageName?: string;
    packagePrice?: number;
    createdAt: string;
}

/**
 * Gửi email thông báo đơn đăng ký tư vấn website mới đến admin
 */
export async function sendWebConsultationEmail(data: WebConsultationEmailData): Promise<void> {
    // Kiểm tra cấu hình Gmail
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        console.warn('Gmail SMTP not configured. Skipping email notification.');
        return;
    }

    const adminEmail = process.env.ADMIN_EMAIL || process.env.GMAIL_USER;

    try {
        const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
        
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: gmailPass,
            },
        });

        const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }
        .logo { height: 50px; margin-bottom: 16px; }
        .header-title { color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; }
        .header-subtitle { color: #e0e7ff; font-size: 16px; margin: 8px 0 0 0; }
        .content { padding: 40px 30px; }
        .alert-badge { background: #10b981; color: white; display: inline-block; padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: 600; margin-bottom: 24px; }
        .section { margin-bottom: 32px; }
        .section-title { color: #1e293b; font-size: 18px; font-weight: 600; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
        .info-row { display: flex; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
        .info-label { color: #64748b; font-size: 14px; font-weight: 500; min-width: 140px; }
        .info-value { color: #1e293b; font-size: 14px; font-weight: 600; flex: 1; }
        .price-highlight { color: #dc2626; font-size: 20px; font-weight: 700; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 24px 0; }
        .footer { background: #f8fafc; padding: 24px 30px; text-align: center; color: #64748b; font-size: 13px; border-top: 1px solid #e2e8f0; }
        .footer-link { color: #667eea; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="https://res.cloudinary.com/dg6pbubrz/image/upload/v1764504642/logi_Anbi_owe5c2.png" alt="Anbi Company" class="logo">
            <h1 class="header-title">🎉 Đơn Đăng Ký Mới</h1>
            <p class="header-subtitle">Tư vấn thiết kế website</p>
        </div>
        
        <div class="content">
            <div class="alert-badge">✨ ĐƠN MỚI CẦN XỬ LÝ</div>
            
            <div class="section">
                <div class="section-title">👤 Thông tin khách hàng</div>
                <div class="info-row">
                    <div class="info-label">Họ và tên:</div>
                    <div class="info-value">${data.customerName}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Số điện thoại:</div>
                    <div class="info-value">
                        <a href="tel:${data.customerPhone}" style="color: #2563eb; text-decoration: none;">${data.customerPhone}</a>
                    </div>
                </div>
                ${data.customerEmail ? `
                <div class="info-row">
                    <div class="info-label">Email:</div>
                    <div class="info-value">
                        <a href="mailto:${data.customerEmail}" style="color: #2563eb; text-decoration: none;">${data.customerEmail}</a>
                    </div>
                </div>
                ` : ''}
            </div>
            
            <div class="section">
                <div class="section-title">📦 Thông tin gói dịch vụ</div>
                ${data.packageName ? `
                <div class="info-row">
                    <div class="info-label">Gói website:</div>
                    <div class="info-value">${data.packageName}</div>
                </div>
                ` : ''}
                ${data.packagePrice ? `
                <div class="info-row">
                    <div class="info-label">Giá ưu đãi:</div>
                    <div class="info-value price-highlight">${data.packagePrice.toLocaleString('vi-VN')}₫</div>
                </div>
                ` : ''}
                <div class="info-row">
                    <div class="info-label">Thời gian:</div>
                    <div class="info-value">${new Date(data.createdAt).toLocaleString('vi-VN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}</div>
                </div>
            </div>
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 8px; margin-top: 24px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                    <strong>💡 Liên hệ:</strong> Đội ngũ của chúng tôi sẽ liên hệ bạn sớm nhất cảm ơn bạn đã tin tưởng Anbi!
                </p>
            </div>
        </div>
        <div class="footer">
            <p style="margin: 0 0 8px 0;">Email tự động từ hệ thống Anbi </p>
        </div>
    </div>
</body>
</html>
        `;

    const textContent = `
🎉 ĐƠN ĐĂNG KÝ TƯ VẤN WEBSITE MỚI

👤 THÔNG TIN KHÁCH HÀNG:
- Họ và tên: ${data.customerName}
- Số điện thoại: ${data.customerPhone}
${data.customerEmail ? `- Email: ${data.customerEmail}` : ''}

📦 THÔNG TIN GÓI DỊCH VỤ:
${data.packageName ? `- Gói website: ${data.packageName}` : ''}
${data.packagePrice ? `- Giá ưu đãi: ${data.packagePrice.toLocaleString('vi-VN')}₫` : ''}
- Thời gian: ${new Date(data.createdAt).toLocaleString('vi-VN')}

---
Truy cập Admin Panel để xem chi tiết: ${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/admin/orders/software
    `.trim();

    await transporter.sendMail({
        from: `Anbi Website System <${process.env.GMAIL_USER}>`,
        to: adminEmail,
        subject: `🔔 Đơn đăng ký tư vấn website mới - ${data.customerName}`,
        text: textContent,
        html: htmlContent,
    });

    console.log(`✅ Email notification sent to ${adminEmail} for new web consultation`);
} catch (error) {
    console.error('❌ Error sending web consultation email:', error);
    // Không throw error để không làm gián đoạn flow chính
}
}

// --- Order Email Types and Function ---

interface OrderProduct {
    name: string;
    quantity: number;
    price: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedColorCode?: string;
}

interface OrderEmailData {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    paymentMethod: string;
    total: number;
    discount?: number;
    totalAfterDiscount: number;
    products: OrderProduct[];
    createdAt?: string;
    orderId?: string;
    note?: string;
}

/**
 * Gửi email xác nhận đơn hàng cho khách hàng
 */
export async function sendOrderEmail(data: OrderEmailData): Promise<void> {

    // Send order info to Telegram contact form bot
    try {
        const { sendTelegramMessage } = await import('./telegram');
        const shortOrderId = data.orderId ? `#${data.orderId.slice(-6).toUpperCase()}` : '';
        let tgMessage = `<b>Đơn hàng mới từ website</b>\n`;
        tgMessage += `Mã đơn hàng: <b>${shortOrderId}</b>\n`;
        tgMessage += `Họ tên: <b>${data.fullName}</b>\n`;
        tgMessage += `SĐT: <b>${data.phone}</b>\n`;
        tgMessage += `Email: <b>${data.email}</b>\n`;
        tgMessage += `Địa chỉ: <b>${data.address}</b>\n`;
        tgMessage += `Thanh toán: <b>${data.paymentMethod}</b>\n`;
        tgMessage += `Ngày đặt: <b>${data.createdAt ? new Date(data.createdAt).toLocaleString('vi-VN') : ''}</b>\n`;
        if (data.note) {
            tgMessage += `Ghi chú: <b>${data.note}</b>\n`;
        }
        tgMessage += `---\n`;
        tgMessage += `<b>Sản phẩm:</b>\n`;
        tgMessage += data.products.map(p => `- ${p.name}${p.selectedVersion ? ` (v${p.selectedVersion}` : ''}${p.selectedColorCode || p.selectedColor ? `, ${p.selectedColorCode || p.selectedColor}` : ''}${p.selectedVersion ? ')' : ''} x${p.quantity} (${p.price.toLocaleString('vi-VN')}₫)`).join('\n');
        tgMessage += `\nTạm tính: <b>${data.total.toLocaleString('vi-VN')}₫</b>`;
        if (data.discount) tgMessage += `\nGiảm giá: <b>-${data.discount.toLocaleString('vi-VN')}₫</b>`;
        tgMessage += `\nTổng thanh toán: <b>${data.totalAfterDiscount.toLocaleString('vi-VN')}₫</b>`;
        await sendTelegramMessage(
            tgMessage,
            process.env.TELEGRAM_BOT_TOKEN_CONTACT_FORM,
            process.env.TELEGRAM_CHAT_ID_CONTACT_FORM
        );
    } catch (err) {
        console.error('❌ Error sending order info to Telegram:', err);
    }

    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        console.warn('Gmail SMTP not configured. Skipping order email.');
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

        // Format orderId as short code (e.g. #B3FB7C)
        const shortOrderId = data.orderId ? `#${data.orderId.slice(-6).toUpperCase()}` : '';
        // Use normalized payment method label
        const paymentMethodLabel = getPaymentMethodLabel(data.paymentMethod);

        const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Xác nhận đơn hàng</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f8fafc; }
        .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; padding: 32px 24px; text-align: center; }
        .content { padding: 32px 24px; }
        .section-title { font-size: 18px; font-weight: 600; margin-bottom: 12px; }
        .info-row { margin-bottom: 8px; }
        .info-label { color: #64748b; min-width: 120px; display: inline-block; }
        .info-value { color: #1e293b; font-weight: 600; }
        .product-table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
        .product-table th, .product-table td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
        .product-table th { background: #f1f5f9; }
        .total { color: #dc2626; font-size: 18px; font-weight: 700; }
        .footer { background: #f8fafc; color: #64748b; text-align: center; padding: 16px; font-size: 13px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🛒 Đặt hàng thành công!</h1>
            <p>Cảm ơn bạn đã mua hàng tại Anbi!</p>
        </div>
        <div class="content">
            <div class="section-title">Thông tin đơn hàng</div>
            <div class="info-row"><span class="info-label">Mã đơn hàng:</span> <span class="info-value">${shortOrderId}</span></div>
            <div class="info-row"><span class="info-label">Họ tên:</span> <span class="info-value">${data.fullName}</span></div>
            <div class="info-row"><span class="info-label">Số điện thoại:</span> <span class="info-value">${data.phone}</span></div>
            <div class="info-row"><span class="info-label">Địa chỉ:</span> <span class="info-value">${data.address}</span></div>
            <div class="info-row"><span class="info-label">Phương thức thanh toán:</span> <span class="info-value">${paymentMethodLabel}</span></div>
            <div class="info-row"><span class="info-label">Ngày đặt:</span> <span class="info-value">${data.createdAt ? new Date(data.createdAt).toLocaleString('vi-VN') : ''}</span></div>
            ${data.note ? `<div class="info-row"><span class="info-label">Ghi chú:</span> <span class="info-value">${data.note}</span></div>` : ''}
            <div class="section-title" style="margin-top:24px;">Sản phẩm</div>
            <table class="product-table">
                <thead>
                    <tr><th>Tên sản phẩm</th><th>Phiên bản</th><th>Màu sắc</th><th>Số lượng</th><th>Đơn giá</th></tr>
                </thead>
                <tbody>
                    ${data.products.map(p => `<tr><td>${p.name}</td><td>${p.selectedVersion || '-'}</td><td>${p.selectedColorCode || p.selectedColor || '-'}</td><td>${p.quantity}</td><td>${p.price.toLocaleString('vi-VN')}₫</td></tr>`).join('')}
                </tbody>
            </table>
            <div class="info-row" style="margin-top:16px;"><span class="info-label">Tạm tính:</span> <span class="info-value">${data.total.toLocaleString('vi-VN')}₫</span></div>
            ${data.discount ? `<div class="info-row"><span class="info-label">Giảm giá:</span> <span class="info-value">-${data.discount.toLocaleString('vi-VN')}₫</span></div>` : ''}
            <div class="info-row total">Tổng thanh toán: ${data.totalAfterDiscount.toLocaleString('vi-VN')}₫</div>
        </div>
        <div class="footer">Đây là email tự động từ hệ thống Anbi. Nếu có thắc mắc, vui lòng liên hệ hỗ trợ.</div>
    </div>
</body>
</html>
        `;

        const textContent = [
            'ĐẶT HÀNG THÀNH CÔNG!',
            `Mã đơn hàng: ${shortOrderId}`,
            `Họ tên: ${data.fullName}`,
            `Số điện thoại: ${data.phone}`,
            `Địa chỉ: ${data.address}`,
            `Phương thức thanh toán: ${paymentMethodLabel}`,
            `Ngày đặt: ${data.createdAt ? new Date(data.createdAt).toLocaleString('vi-VN') : ''}`,
            data.note ? `Ghi chú: ${data.note}` : '',
            '',
            'Sản phẩm:',
            ...data.products.map(p => `- ${p.name}${p.selectedVersion ? ` (v${p.selectedVersion}` : ''}${p.selectedColorCode || p.selectedColor ? `, ${p.selectedColorCode || p.selectedColor}` : ''}${p.selectedVersion ? ')' : ''} x${p.quantity} (${p.price.toLocaleString('vi-VN')}₫)`),
            '',
            `Tạm tính: ${data.total.toLocaleString('vi-VN')}₫`,
            data.discount ? `Giảm giá: -${data.discount.toLocaleString('vi-VN')}₫` : '',
            `Tổng thanh toán: ${data.totalAfterDiscount.toLocaleString('vi-VN')}₫`,
            '',
            '---',
            'Đây là email tự động từ hệ thống Anbi. Nếu có thắc mắc, vui lòng liên hệ hỗ trợ.'
        ].filter(Boolean).join('\n');

        await transporter.sendMail({
            from: `Anbi Shop <${process.env.GMAIL_USER}>`,
            to: data.email,
            subject: `Xác nhận đơn hàng ${shortOrderId} tại Anbi`,
            text: textContent,
            html: htmlContent,
        });
        console.log(`✅ Order email sent to ${data.email}`);
    } catch (error) {
        console.error('❌ Error sending order email:', error);
    }
}

/**
 * Send confirmation email to customer when they register for a service package
 */
export async function sendServicePackageConfirmationEmail(data: {
    fullName: string;
    email: string;
    phone: string;
    packageName: string;
    packagePrice: string;
    company?: string;
    website?: string;
    message?: string;
}): Promise<void> {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        console.warn('Gmail SMTP not configured. Skipping email notification.');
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

        const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, #ff8c42 0%, #ff6b35 100%); padding: 40px 30px; text-align: center; }
        .logo { height: 50px; margin-bottom: 16px; }
        .header-title { color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; }
        .header-subtitle { color: #ffe0d0; font-size: 16px; margin: 8px 0 0 0; }
        .content { padding: 40px 30px; }
        .alert-badge { background: #10b981; color: white; display: inline-block; padding: 10px 20px; border-radius: 25px; font-size: 14px; font-weight: 600; margin-bottom: 24px; }
        .section { margin-bottom: 32px; }
        .section-title { color: #ff6b35; font-size: 18px; font-weight: 600; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #ffe0d0; }
        .info-row { display: flex; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
        .info-label { color: #64748b; font-size: 14px; font-weight: 500; min-width: 140px; }
        .info-value { color: #1e293b; font-size: 14px; font-weight: 600; flex: 1; }
        .price-highlight { color: #ff6b35; font-size: 20px; font-weight: 700; }
        .note-box { background: #fff7f0; padding: 16px; border-left: 4px solid #ff6b35; border-radius: 4px; margin: 20px 0; }
        .note-text { color: #7c2d12; font-size: 14px; margin: 0; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #ff8c42 0%, #ff6b35 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 24px 0; }
        .footer { background: #f8fafc; padding: 24px 30px; text-align: center; color: #64748b; font-size: 13px; border-top: 1px solid #e2e8f0; }
        .footer-link { color: #ff6b35; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="https://res.cloudinary.com/dg6pbubrz/image/upload/v1764504642/logi_Anbi_owe5c2.png" alt="Anbi Company" class="logo">
            <h1 class="header-title">✅ Đã Nhận Đơn Đăng Ký</h1>
            <p class="header-subtitle">Dịch vụ SEO Website tổng thể</p>
        </div>
        
        <div class="content">
            <div class="alert-badge">🎉 ĐƠN ĐĂNG KÝ THÀNH CÔNG</div>
            
            <p style="color: #1e293b; font-size: 16px; line-height: 1.6;">
                Xin chào <strong>${data.fullName}</strong>,<br><br>
                Cảm ơn bạn đã đăng ký dịch vụ SEO Website tổng thể tại Anbi. Chúng tôi đã nhận được đơn đăng ký của bạn và sẽ liên hệ với bạn trong thời gian sớm nhất để tư vấn chi tiết.
            </p>
            
            <div class="section">
                <div class="section-title">📋 Thông tin đơn đăng ký</div>
                <div class="info-row">
                    <div class="info-label">Gói dịch vụ:</div>
                    <div class="info-value">${data.packageName}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Giá:</div>
                    <div class="info-value"><span class="price-highlight">${data.packagePrice}</span></div>
                </div>
                ${data.company ? `
                <div class="info-row">
                    <div class="info-label">Công ty:</div>
                    <div class="info-value">${data.company}</div>
                </div>
                ` : ''}
                ${data.website ? `
                <div class="info-row">
                    <div class="info-label">Website:</div>
                    <div class="info-value"><a href="${data.website}" style="color: #ff6b35; text-decoration: none;">${data.website}</a></div>
                </div>
                ` : ''}
            </div>

            <div class="section">
                <div class="section-title">👤 Thông tin liên hệ</div>
                <div class="info-row">
                    <div class="info-label">Họ và tên:</div>
                    <div class="info-value">${data.fullName}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Số điện thoại:</div>
                    <div class="info-value"><a href="tel:${data.phone}" style="color: #ff6b35; text-decoration: none;">${data.phone}</a></div>
                </div>
                <div class="info-row">
                    <div class="info-label">Email:</div>
                    <div class="info-value"><a href="mailto:${data.email}" style="color: #ff6b35; text-decoration: none;">${data.email}</a></div>
                </div>
            </div>

            ${data.message ? `
            <div class="section">
                <div class="section-title">💬 Ghi chú</div>
                <p style="color: #1e293b; font-size: 14px; margin: 0;">${data.message}</p>
            </div>
            ` : ''}

            <div class="note-box">
                <p class="note-text">
                    <strong>📞 Bước tiếp theo:</strong> Chúng tôi sẽ gọi điện thoại hoặc gửi email để tư vấn chi tiết về gói dịch vụ của bạn trong vòng 24 giờ.
                </p>
            </div>

            <p style="color: #64748b; font-size: 14px; text-align: center; margin-top: 32px;">
                Nếu có bất kỳ câu hỏi nào, vui lòng liên hệ với chúng tôi.
            </p>
        </div>

        <div class="footer">
            <p style="margin: 0 0 8px 0;">© 2024 Anbi Company. Tất cả các quyền được bảo lưu.</p>
            <p style="margin: 0;">
                <a href="https://anbi.vn" class="footer-link">Truy cập website</a> | 
                <a href="mailto:contact@anbi.vn" class="footer-link">Liên hệ</a>
            </p>
        </div>
    </div>
</body>
</html>
`;

        const textContent = [
            `Xin chào ${data.fullName},`,
            `Cảm ơn bạn đã đăng ký dịch vụ SEO Website tại Anbi.`,
            `Thông tin đơn đăng ký:`,
            `- Gói dịch vụ: ${data.packageName}`,
            `- Giá: ${data.packagePrice}`,
            data.company && `- Công ty: ${data.company}`,
            data.website && `- Website: ${data.website}`,
            ``,
            `Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất để tư vấn chi tiết.`,
            ``,
            `Số điện thoại liên hệ: ${data.phone}`,
            `Email: ${data.email}`,
        ].filter(Boolean).join('\n');

        await transporter.sendMail({
            from: `Anbi SEO <${process.env.GMAIL_USER}>`,
            to: data.email,
            subject: `✅ Xác nhận đơn đăng ký dịch vụ SEO - ${data.packageName}`,
            text: textContent,
            html: htmlContent,
        });
        console.log(`✅ Service package confirmation email sent to ${data.email}`);
    } catch (error) {
        console.error('❌ Error sending service package confirmation email:', error);
        // Don't throw error - registration is already saved, email is just a bonus feature
    }
}

/**
 * Gửi email thông báo ứng tuyển công việc đến người đăng tin
 */
export async function sendJobApplicationEmail(data: {
    jobPosterEmail: string;
    jobTitle: string;
    companyName: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    coverLetter: string;
    cvFileName?: string;
    cvFileBase64?: string;
}): Promise<void> {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        console.warn('Gmail SMTP not configured. Skipping job application email notification.');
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

        const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; }
        .container { max-width: 700px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 30px; text-align: center; }
        .logo { height: 50px; margin-bottom: 16px; }
        .header-title { color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; }
        .header-subtitle { color: #d1fae5; font-size: 16px; margin: 8px 0 0 0; }
        .content { padding: 40px 30px; }
        .alert-badge { background: #10b981; color: white; display: inline-block; padding: 10px 20px; border-radius: 25px; font-size: 14px; font-weight: 600; margin-bottom: 24px; }
        .section { margin-bottom: 32px; }
        .section-title { color: #10b981; font-size: 18px; font-weight: 600; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #d1fae5; }
        .info-row { display: flex; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
        .info-label { color: #64748b; font-size: 14px; font-weight: 500; min-width: 140px; }
        .info-value { color: #1e293b; font-size: 14px; font-weight: 600; flex: 1; }
        .cover-letter-box { background: #f0fdf4; padding: 16px; border-left: 4px solid #10b981; border-radius: 4px; margin: 20px 0; }
        .cover-letter-text { color: #166534; font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-wrap; word-wrap: break-word; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 24px 0; }
        .footer { background: #f8fafc; padding: 24px 30px; text-align: center; color: #64748b; font-size: 13px; border-top: 1px solid #e2e8f0; }
        .footer-link { color: #10b981; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 class="header-title">📋 Ứng viên mới nộp CV</h1>
            <p class="header-subtitle">Thông báo ứng tuyển công việc</p>
        </div>
        
        <div class="content">
            <div class="alert-badge">✨ CÓ ỨNG VIÊN MỚI CHO VỊ TRÍ: ${data.jobTitle}</div>
            
            <div class="section">
                <div class="section-title">📌 Thông tin vị trí tuyển dụng</div>
                <div class="info-row">
                    <div class="info-label">Vị trí:</div>
                    <div class="info-value">${data.jobTitle}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Công ty:</div>
                    <div class="info-value">${data.companyName}</div>
                </div>
            </div>
            
            <div class="section">
                <div class="section-title">👤 Thông tin ứng viên</div>
                <div class="info-row">
                    <div class="info-label">Họ và tên:</div>
                    <div class="info-value">${data.applicantName}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Email:</div>
                    <div class="info-value"><a href="mailto:${data.applicantEmail}" style="color: #10b981; text-decoration: none;">${data.applicantEmail}</a></div>
                </div>
                <div class="info-row">
                    <div class="info-label">Số điện thoại:</div>
                    <div class="info-value"><a href="tel:${data.applicantPhone}" style="color: #10b981; text-decoration: none;">${data.applicantPhone}</a></div>
                </div>
                ${data.cvFileName ? `
                <div class="info-row">
                    <div class="info-label">Tên tệp CV:</div>
                    <div class="info-value">${data.cvFileName}</div>
                </div>
                ` : ''}
            </div>

            ${data.coverLetter ? `
            <div class="section">
                <div class="section-title">💬 Thư xin việc</div>
                <div class="cover-letter-box">
                    <p class="cover-letter-text">${data.coverLetter}</p>
                </div>
            </div>
            ` : ''}

            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 24px 0;">
    <p style="color: #166534; font-size: 14px; margin: 0 0 12px 0;">
        <strong>📁 CV & Tài liệu:</strong> CV và tất cả thông tin ứng viên đã được gửi về email này. Bạn có thể tải xuống hoặc kiểm tra trực tiếp tại hệ thống.
    </p>
    <p style="color: #166534; font-size: 14px; margin: 0 0 12px 0;">
        <strong>⚠️ Lưu ý:</strong> Không được sử dụng thông tin ứng viên vào bất kỳ mục đích nào khác ngoài tuyển dụng.
    </p>
    <p style="color: #166534; font-size: 14px; margin: 0;">
        <strong>💡 Gợi ý:</strong> Liên hệ ngay với ứng viên để kịp thời tuyển dụng những ứng viên phù hợp.
    </p>
</div>

            <p style="color: #64748b; font-size: 14px; text-align: center; margin-top: 32px;">
                Đây là thông báo tự động từ hệ thống. Vui lòng không trả lời email này.
            </p>
        </div>

        <div class="footer">
            <p style="margin: 0;">Hệ thống quản lý tuyển dụng - Anbi</p>
        </div>
    </div>
</body>
</html>
`;

        const textContent = [
            `Thông báo ứng tuyển công việc mới`,
            ``,
            `Vị trí: ${data.jobTitle}`,
            `Công ty: ${data.companyName}`,
            ``,
            `THÔNG TIN ỨNG VIÊN:`,
            `Họ và tên: ${data.applicantName}`,
            `Email: ${data.applicantEmail}`,
            `Số điện thoại: ${data.applicantPhone}`,
            data.cvFileName && `Tên tệp CV: ${data.cvFileName}`,
            ``,
            `THƯ XIN VIỆC:`,
            `${data.coverLetter}`,
            ``,
            `CV và tất cả thông tin ứng viên đã được gửi về email này.`,
            `Hãy liên hệ ngay với ứng viên để tuyển dụng.`,
        ].filter(Boolean).join('\n');

        // Prepare email attachments
        const attachments = [];
        if (data.cvFileBase64 && data.cvFileName) {
            try {
                const cvBuffer = Buffer.from(data.cvFileBase64, 'base64');
                attachments.push({
                    filename: data.cvFileName,
                    content: cvBuffer,
                });
            } catch (attachmentError) {
                console.error('Error processing CV attachment:', attachmentError);
            }
        }

        const mailOptions = {
            from: `Anbi Job Application <${process.env.GMAIL_USER}>`,
            to: data.jobPosterEmail,
            subject: `📋 Ứng viên mới: ${data.applicantName} ứng tuyển vị trí ${data.jobTitle}`,
            text: textContent,
            html: htmlContent,
            ...(attachments.length > 0 && { attachments }),
        } as unknown as Parameters<typeof transporter.sendMail>[0];

        await transporter.sendMail(mailOptions);
        console.log(`✅ Job application email sent to ${data.jobPosterEmail}`);
    } catch (error) {
        console.error('❌ Error sending job application email:', error);
        // Don't throw error - application is already saved, email is just a bonus feature
    }
}

import nodemailer from 'nodemailer';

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

📦 THÔNG TIN GỚI DỊCH VỤ:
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

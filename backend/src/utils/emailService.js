const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Configure email transporter using environment variables
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true' || false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection configuration
    this.verifyConnection();
  }

  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Email service is ready to send emails');
    } catch (error) {
      console.error('❌ Email service configuration error:', error.message);
    }
  }

  async sendOrderConfirmation(orderData) {
    const { customer_email, customer_name, order_number, total_price, pickup_date } = orderData;

    // Skip email sending if no customer email provided
    if (!customer_email) {
      console.log('No customer email provided, skipping email notification');
      return { success: true, message: 'Email skipped - no address provided' };
    }

    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@alasklasik.com',
      to: customer_email,
      subject: `Konfirmasi Pesanan Alas Klasik - ${order_number}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #22939e; color: white; padding: 20px; text-align: center;">
            <h1>Alas Klasik Shoes Clean</h1>
            <h2>Konfirmasi Pesanan</h2>
          </div>
          
          <div style="padding: 20px; background-color: #f9f9f9;">
            <p>Halo <strong>${customer_name}</strong>,</p>
            
            <p>Terima kasih telah mempercayakan sepatu Anda kepada Alas Klasik Shoes Clean. Pesanan Anda telah kami terima dengan detail sebagai berikut:</p>
            
            <div style="background-color: white; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #22939e; margin-top: 0;">Detail Pesanan</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Nomor Pesanan:</strong></td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${order_number}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Total Pembayaran:</strong></td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;">Rp ${total_price.toLocaleString('id-ID')}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Tanggal Penjemputan:</strong></td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${pickup_date}</td>
                </tr>
              </table>
            </div>
            
            <div style="background-color: #e6f7ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h4 style="color: #22939e; margin-top: 0;">Langkah Selanjutnya:</h4>
              <ol style="margin: 0; padding-left: 20px;">
                <li>Tim kami akan menghubungi Anda untuk konfirmasi jadwal penjemputan</li>
                <li>Pastikan sepatu Anda siap untuk dijemput sesuai jadwal</li>
                <li>Kami akan memberikan update status pesanan secara berkala</li>
              </ol>
            </div>
            
            <p>Jika Anda memiliki pertanyaan, jangan ragu untuk menghubungi kami:</p>
            <ul style="list-style: none; padding: 0;">
              <li>📱 WhatsApp: +62 812-3456-7890</li>
              <li>📞 Telepon: (021) 1234-5678</li>
              <li>📧 Email: info@alasklasik.com</li>
            </ul>
            
            <p style="margin-top: 30px;">Terima kasih atas kepercayaan Anda!</p>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
              <p style="color: #666; font-size: 12px;">
                Email ini dikirim otomatis. Mohon jangan membalas email ini.<br>
                © 2025 Alas Klasik Shoes Clean. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Failed to send email:', error);
      // Don't throw error - email failure shouldn't prevent order creation
      return { success: false, error: error.message };
    }
  }

  async sendOrderStatusUpdate(orderData, newStatus) {
    const { customer_email, customer_name, order_number } = orderData;

    if (!customer_email) {
      return { success: true, message: 'Email skipped - no address provided' };
    }

    const statusMessages = {
      'in_progress': 'Pesanan Anda sedang dikerjakan',
      'ready': 'Sepatu Anda sudah selesai dan siap diambil',
      'completed': 'Pesanan Anda telah selesai',
      'cancelled': 'Pesanan Anda dibatalkan'
    };

    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@alasklasik.com',
      to: customer_email,
      subject: `Update Status Pesanan - ${order_number}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #22939e; color: white; padding: 20px; text-align: center;">
            <h1>Alas Klasik Shoes Clean</h1>
            <h2>Update Status Pesanan</h2>
          </div>
          
          <div style="padding: 20px; background-color: #f9f9f9;">
            <p>Halo <strong>${customer_name}</strong>,</p>
            
            <p>Status pesanan Anda <strong>${order_number}</strong> telah diperbarui:</p>
            
            <div style="background-color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <h3 style="color: #22939e; margin: 0;">${statusMessages[newStatus] || 'Status diperbarui'}</h3>
            </div>
            
            <p>Terima kasih atas kepercayaan Anda!</p>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
              <p style="color: #666; font-size: 12px;">
                © 2025 Alas Klasik Shoes Clean. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Failed to send status update email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendPasswordResetEmail(email, name, resetToken, userRole = 'customer') {
    // Skip email sending if no email provided
    if (!email) {
      console.log('No email provided, skipping password reset email');
      return { success: false, message: 'No email address provided' };
    }

    // Use different frontend URL based on user role
    const frontendUrl = userRole === 'admin' 
      ? process.env.ADMIN_FRONTEND_URL || 'http://localhost:3000'
      : process.env.FRONTEND_URL || 'http://localhost:5173';
    
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    const mailOptions = {
      from: {
        name: process.env.EMAIL_FROM_NAME || 'Alas Klasik Shoes Clean',
        address: process.env.EMAIL_FROM || process.env.EMAIL_USER
      },
      to: email,
      subject: 'Reset Password - Alas Klasik Shoes Clean',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #22939e; color: white; padding: 20px; text-align: center;">
            <h1>Alas Klasik Shoes Clean</h1>
            <h2>Reset Password</h2>
          </div>
          
          <div style="padding: 20px; background-color: #f9f9f9;">
            <p>Halo <strong>${name}</strong>,</p>
            
            <p>Kami menerima permintaan untuk reset password akun ${userRole === 'admin' ? 'admin' : 'member'} Anda. Jika Anda yang meminta reset password, silakan klik tombol di bawah ini:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #22939e; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Reset Password
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px;">
              Atau copy dan paste link berikut di browser Anda:<br>
              <a href="${resetUrl}" style="color: #22939e; word-break: break-all;">${resetUrl}</a>
            </p>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>Penting:</strong> Link reset password ini akan expire dalam 1 jam. Jika Anda tidak meminta reset password, abaikan email ini.
              </p>
            </div>
            
            <p>Jika Anda mengalami kesulitan dengan tombol di atas, copy dan paste link berikut ke browser Anda.</p>
            
            <p>Terima kasih,<br>Tim Alas Klasik Shoes Clean</p>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
              <p style="color: #666; font-size: 12px;">
                © 2025 Alas Klasik Shoes Clean. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent successfully:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();

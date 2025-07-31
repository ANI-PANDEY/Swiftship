const nodemailer = require("nodemailer")

// Create transporter
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

// Email templates
const templates = {
  welcome: (data) => ({
    subject: "Welcome to SwiftShip Couriers!",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #3B82F6;">Welcome to SwiftShip!</h1>
        <p>Dear ${data.firstName} ${data.lastName},</p>
        <p>Thank you for joining SwiftShip Couriers. We're excited to help you with all your delivery needs.</p>
        <p>With SwiftShip, you can:</p>
        <ul>
          <li>Book deliveries in minutes</li>
          <li>Track packages in real-time</li>
          <li>Get instant support via WhatsApp</li>
          <li>Enjoy competitive pricing</li>
        </ul>
        <p>Start your first delivery today!</p>
        <a href="${process.env.FRONTEND_URL}/book" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Book Delivery</a>
        <p>Best regards,<br>SwiftShip Team</p>
      </div>
    `,
  }),

  orderConfirmation: (data) => ({
    subject: `Order Confirmed - ${data.orderId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #10B981;">Order Confirmed!</h1>
        <p>Your order <strong>${data.orderId}</strong> has been confirmed.</p>
        <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Order Details:</h3>
          <p><strong>From:</strong> ${data.sender.name}, ${data.sender.address.city}</p>
          <p><strong>To:</strong> ${data.recipient.name}, ${data.recipient.address.city}</p>
          <p><strong>Package:</strong> ${data.package.description}</p>
          <p><strong>Total:</strong> ₹${data.pricing.total}</p>
        </div>
        <p>Track your package: <a href="${process.env.FRONTEND_URL}/track?id=${data.orderId}">${data.orderId}</a></p>
        <p>Best regards,<br>SwiftShip Team</p>
      </div>
    `,
  }),

  statusUpdate: (data) => ({
    subject: `Package Update - ${data.orderId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #3B82F6;">Package Update</h1>
        <p>Your package <strong>${data.orderId}</strong> status has been updated.</p>
        <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #10B981;">${data.status}</h3>
          <p>${data.description}</p>
          <p><strong>Location:</strong> ${data.location}</p>
          <p><strong>Time:</strong> ${new Date(data.timestamp).toLocaleString()}</p>
        </div>
        <p>Track your package: <a href="${process.env.FRONTEND_URL}/track?id=${data.orderId}">${data.orderId}</a></p>
        <p>Best regards,<br>SwiftShip Team</p>
      </div>
    `,
  }),
}

// Send email function
const sendEmail = async ({ to, subject, template, data, html }) => {
  try {
    let emailContent

    if (template && templates[template]) {
      emailContent = templates[template](data)
    } else {
      emailContent = { subject, html }
    }

    const mailOptions = {
      from: `"SwiftShip Couriers" <${process.env.SMTP_USER}>`,
      to,
      subject: emailContent.subject,
      html: emailContent.html,
    }

    const result = await transporter.sendMail(mailOptions)
    console.log("Email sent successfully:", result.messageId)
    return result
  } catch (error) {
    console.error("Email sending failed:", error)
    throw error
  }
}

module.exports = {
  sendEmail,
}

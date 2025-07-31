const Notification = require("../models/Notification")
const { sendEmail } = require("./emailService")
const { sendSMS } = require("./smsService")
const { sendWhatsApp } = require("./whatsappService")

const sendNotification = async ({ userId, type, title, message, data = {}, channels = ["email", "push"] }) => {
  try {
    // Create notification record
    const notification = new Notification({
      userId,
      type,
      title,
      message,
      data,
    })

    // Send via different channels
    const promises = []

    if (channels.includes("email")) {
      promises.push(
        sendEmail({
          to: data.userEmail,
          template: "statusUpdate",
          data: { ...data, title, message },
        })
          .then(() => {
            notification.channels.email.sent = true
            notification.channels.email.sentAt = new Date()
          })
          .catch((error) => {
            notification.channels.email.error = error.message
          }),
      )
    }

    if (channels.includes("sms")) {
      promises.push(
        sendSMS({
          to: data.userPhone,
          message: `${title}: ${message}`,
        })
          .then(() => {
            notification.channels.sms.sent = true
            notification.channels.sms.sentAt = new Date()
          })
          .catch((error) => {
            notification.channels.sms.error = error.message
          }),
      )
    }

    if (channels.includes("whatsapp")) {
      promises.push(
        sendWhatsApp({
          to: data.userWhatsApp,
          message: `${title}: ${message}`,
        })
          .then(() => {
            notification.channels.whatsapp.sent = true
            notification.channels.whatsapp.sentAt = new Date()
          })
          .catch((error) => {
            notification.channels.whatsapp.error = error.message
          }),
      )
    }

    // Wait for all channels to complete
    await Promise.allSettled(promises)

    // Save notification
    await notification.save()

    return notification
  } catch (error) {
    console.error("Notification sending failed:", error)
    throw error
  }
}

module.exports = {
  sendNotification,
}

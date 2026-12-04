import axios from "axios";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

// Generic email sender
export const sendEmail = async ({ to, toName, subject, htmlContent, replyTo }) => {
  const payload = {
    sender: {
      name: "Eastern Homes",
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: [{ email: to, name: toName || to }],
    subject,
    htmlContent,
  };

  if (replyTo) {
    payload.replyTo = { email: replyTo };
  }

  const response = await axios.post(BREVO_API_URL, payload, {
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  return response.data;
};

// Acknowledgment email to the person who contacted us
export const sendContactAcknowledgment = async ({ name, email, subject, message }) => {
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px;">
      <h2 style="color: #1B2A4A;">Thank you for reaching out, ${name}!</h2>
      <p>We have received your message regarding <strong>"${subject}"</strong> and our team will get back to you shortly.</p>
      <p>Here is a copy of your message:</p>
      <blockquote style="border-left: 4px solid #F5B041; padding-left: 12px; color: #555;">
        ${message}
      </blockquote>
      <p style="margin-top: 24px;">Best regards,<br/><strong>Eastern Homes Team</strong></p>
      <hr style="border: none; border-top: 1px solid #eaeaea; margin: 24px 0;" />
      <p style="font-size: 12px; color: #888;">This is an automated acknowledgment. Please do not reply to this email.</p>
    </div>
  `;

  return sendEmail({
    to: email,
    toName: name,
    subject: `We received your message - ${subject}`,
    htmlContent,
  });
};

// Notification email to the admin
export const sendAdminContactNotification = async ({ name, email, phone, subject, message }) => {
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px;">
      <h2 style="color: #1B2A4A;">📬 New Contact Message</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Phone:</strong> ${phone}</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <p><strong>Message:</strong></p>
      <blockquote style="border-left: 4px solid #F5B041; padding-left: 12px; color: #555;">
        ${message}
      </blockquote>
      <p style="margin-top: 24px;">Log in to your dashboard to reply.</p>
    </div>
  `;

  return sendEmail({
    to: process.env.ADMIN_NOTIFICATION_EMAIL,
    toName: "Eastern Homes Admin",
    subject: `New Contact: ${subject}`,
    htmlContent,
    replyTo: email,
  });
};

// Admin reply email to the customer
export const sendAdminReply = async ({ name, email, subject, reply }) => {
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px;">
      <h2 style="color: #1B2A4A;">Reply to your message: ${subject}</h2>
      <p>Hi ${name},</p>
      <blockquote style="border-left: 4px solid #F5B041; padding-left: 12px; color: #555;">
        ${reply}
      </blockquote>
      <p style="margin-top: 24px;">Best regards,<br/><strong>Eastern Homes Team</strong></p>
    </div>
  `;

  return sendEmail({
    to: email,
    toName: name,
    subject: `Re: ${subject}`,
    htmlContent,
  });
};
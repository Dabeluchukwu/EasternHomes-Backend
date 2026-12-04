import Message from "../models/Message.js";
import {
  sendContactAcknowledgment,
  sendAdminContactNotification,
  sendAdminReply,
} from "../utils/brevo.js";

// @desc    Submit a contact message (public)
// @route   POST /api/contact
export const submitContact = async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!name || !email || !phone || !subject || !message) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const newMessage = await Message.create({ name, email, phone, subject, message });

    // Fire-and-forget: do NOT await. API responds immediately even if emails fail.
    Promise.allSettled([
      sendContactAcknowledgment({ name, email, subject, message }),
      sendAdminContactNotification({ name, email, phone, subject, message }),
    ]).then((results) => {
      results.forEach((r, i) => {
        if (r.status === "rejected") {
          console.error(`Contact email ${i} failed:`, r.reason?.message || r.reason);
        }
      });
    });

    res.status(201).json({ message: "Message sent successfully", _id: newMessage._id });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all messages (admin)
// @route   GET /api/contact
export const getMessages = async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Mark a message as read
// @route   PUT /api/contact/:id/read
export const markAsRead = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: "Message not found" });

    if (message.status === "unread") {
      message.status = "read";
      await message.save();
    }

    res.json(message);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Reply to a message
// @route   POST /api/contact/:id/reply
export const replyToMessage = async (req, res) => {
  const { reply } = req.body;

  if (!reply || reply.trim() === "") {
    return res.status(400).json({ message: "Reply text is required" });
  }

  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: "Message not found" });

    // Send email via Brevo (await, because we need to know if it failed before marking replied)
    await sendAdminReply({
      name: message.name,
      email: message.email,
      subject: message.subject,
      reply,
    });

    message.reply = reply;
    message.status = "replied";
    await message.save();

    res.json(message);
  } catch (error) {
    console.error("Reply error:", error.message);
    res.status(500).json({
      message: "Failed to send reply",
      error: error.message,
    });
  }
};

// @desc    Delete a message
// @route   DELETE /api/contact/:id
export const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: "Message not found" });

    await message.deleteOne();
    res.json({ message: "Message deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
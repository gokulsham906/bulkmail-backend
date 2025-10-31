// 📦 Load environment variables
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ Connect to MongoDB Atlas
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err.message));

// ✅ Define Schema & Model (collection: 'bulkmail')
const Credential = mongoose.model(
  "Credential",
  new mongoose.Schema(
    {
      user: String,
      pass: String,
    },
    { collection: "bulkmail" }
  )
);

// ✅ Default route
app.get("/", (req, res) => {
  res.send("📧 Bulk Mail Server is running successfully!");
});

// ✅ POST route to send emails
app.post("/sendmail", async (req, res) => {
  const { msg, emailList } = req.body;

  if (!emailList || !Array.isArray(emailList) || emailList.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "❌ No valid email list provided." });
  }

  try {
    // Fetch credentials from DB
    const data = await Credential.findOne();
    if (!data) throw new Error("No credentials found in MongoDB collection.");

    console.log("✅ Credentials loaded for:", data.user);

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: data.user,
        pass: data.pass, // Gmail App Password
      },
    });

    // Verify SMTP connection
    await transporter.verify();
    console.log("✅ SMTP connection verified successfully.");

    // Send emails one by one
    for (const email of emailList) {
      await transporter.sendMail({
        from: data.user,
        to: email,
        subject: "📨 Message from Bulk Mail App",
        text: msg,
      });
      console.log("✅ Email sent to:", email);
    }

    res.json({
      success: true,
      message: "✅ All emails sent successfully!",
    });
  } catch (error) {
    console.error("❌ Error sending emails:", error);
    res.status(500).json({
      success: false,
      message: "❌ Failed to send one or more emails.",
      error: error.message || error,
    });
  }
});

// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

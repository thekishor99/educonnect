var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_nodemailer = __toESM(require("nodemailer"), 1);
var import_cors = __toESM(require("cors"), 1);
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  app.use((0, import_cors.default)());
  app.post("/api/send-school-credentials", async (req, res) => {
    const { email, schoolName, username, password } = req.body;
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.error("Missing SMTP configuration");
      return res.status(500).json({ success: false, error: "Email configuration missing." });
    }
    const transporter = import_nodemailer.default.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    try {
      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject: `[EduConnect] School Admin Credentials for ${schoolName}`,
        text: `Dear ${schoolName} Admin,

Your school account is ready!

Here are your temporary login credentials:
Username: ${username}
Password: ${password}

Please update your password after your first login.

Warm regards,
Super Admin Team`
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ success: false, error: "Failed to send email" });
    }
  });
  const superAdminOtps = /* @__PURE__ */ new Map();
  app.post("/api/send-superadmin-otp", async (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: "Email address is required." });
    }
    const emailLower = email.trim().toLowerCase();
    const otpCode = Math.floor(1e5 + Math.random() * 9e5).toString();
    const expiresAt = Date.now() + 5 * 60 * 1e3;
    superAdminOtps.set(emailLower, { otp: otpCode, expiresAt });
    console.log("=================================================================");
    console.log(`[SECURITY CENTRAL] GENERATED OTP FOR SUPER ADMIN RESET:`);
    console.log(`Account Email: ${emailLower}`);
    console.log(`One-Time Token: ${otpCode}`);
    console.log(`Expires At (UTC): ${new Date(expiresAt).toISOString()}`);
    console.log("=================================================================");
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = import_nodemailer.default.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      try {
        await transporter.sendMail({
          from: process.env.SMTP_USER,
          to: emailLower,
          subject: "[EduConnect Nepal] Super Admin Secure Password Reset OTP",
          text: `Hello Super Admin,

You have requested a password reset for your Super Admin account.

Your 6-digit verification code is: ${otpCode}

This code will expire in 5 minutes (at ${new Date(expiresAt).toLocaleTimeString()}).

If you did not initiate this request, please change your credentials immediately.

Warm regards,
Security Department
EduConnect Nepal Team`
        });
        return res.json({ success: true, emailSent: true });
      } catch (sendError) {
        console.error("Nodemailer failed to deliver OTP email:", sendError);
        return res.json({ success: true, emailSent: false, error: "Failed to send email due to delivery issues, but OTP was successfully simulated." });
      }
    } else {
      return res.json({ success: true, emailSent: false, note: "Simulated dispatch." });
    }
  });
  app.post("/api/verify-superadmin-otp", (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, error: "Email and OTP code are required." });
    }
    const emailLower = email.trim().toLowerCase();
    const stored = superAdminOtps.get(emailLower);
    if (!stored) {
      return res.status(400).json({ success: false, error: "No pending password reset requests exist for this email address." });
    }
    if (Date.now() > stored.expiresAt) {
      superAdminOtps.delete(emailLower);
      return res.status(400).json({ success: false, error: "The verification code has expired. Please request a new OTP." });
    }
    if (stored.otp !== otp.trim()) {
      return res.status(400).json({ success: false, error: "Incorrect verification OTP. Please try again." });
    }
    superAdminOtps.delete(emailLower);
    return res.json({ success: true, message: "Verification successful!" });
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map

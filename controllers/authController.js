const User = require("../models/User");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Admin = require("../models/Admin");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Register a new user
exports.register = async (req, res) => {
  try {
    const { username, email, password, role, adminCode, ...additionalData } =
      req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }

    let finalRole = role;
    let isAdminRegistration = false;

    // Handle admin registration
    if (adminCode) {
      if (adminCode !== process.env.ADMIN_SECRET_CODE) {
        return res.status(403).json({ message: "Invalid admin code" });
      }

      // Verify admin email is in allowed list
      const allowedEmails = process.env.ADMIN_EMAILS.split(",").map((e) =>
        e.trim()
      );
      if (!allowedEmails.includes(email)) {
        return res.status(403).json({
          message: "This email is not authorized for admin access",
        });
      }

      finalRole = "admin";
      isAdminRegistration = true;
    }

    // Validate role for normal registration
    if (!isAdminRegistration && !["patient", "doctor"].includes(role)) {
      return res.status(400).json({ message: "Invalid role specified" });
    }

    // Create new user
    const user = new User({
      username,
      email,
      password,
      role: finalRole,
    });
    await user.save();

    // Create profile based on role
    if (finalRole === "patient") {
      const patient = new Patient({
        user: user._id,
        fullName: additionalData.fullName || username,
        age: additionalData.age || 0,
        gender: additionalData.gender || "other",
        address: additionalData.address || "",
        phone: additionalData.phone || "",
      });
      await patient.save();
    } else if (finalRole === "doctor") {
      const doctor = new Doctor({
        user: user._id,
        fullName: additionalData.fullName || username,
        specialization: additionalData.specialization || "General Physician",
        licenseNumber: additionalData.licenseNumber || "",
        hospital: additionalData.hospital || "",
        contactNumber: additionalData.contactNumber || "",
      });
      await doctor.save();
    } else if (finalRole === "admin") {
      const admin = new Admin({
        user: user._id,
        permissions: additionalData.permissions || [
          "manage_users",
          "manage_patients",
          "manage_doctors",
          "view_analytics",
        ],
      });
      await admin.save();
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        isAdmin: finalRole === "admin",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(201).json({
      token,
      userId: user._id,
      role: user.role,
      isAdmin: finalRole === "admin",
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  }
};

// Login user
// Login user
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username and password required" });
    }

    // Find user
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check role and fetch profile data
    let isAdmin = false;
    let doctorId = null;
    let patientId = null;

    if (user.role === "admin") {
      const adminProfile = await Admin.findOne({ user: user._id });
      if (adminProfile) {
        isAdmin = true;
        await adminProfile.updateAccess();
      }
    } else if (user.role === "doctor") {
      const doctorProfile = await Doctor.findOne({ user: user._id });
      if (doctorProfile) {
        doctorId = doctorProfile._id;
      }
    } else if (user.role === "patient") {
      const patientProfile = await Patient.findOne({ user: user._id });
      if (patientProfile) {
        patientId = patientProfile._id;
      }
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        isAdmin,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Return response with additional data
    res.json({
      token,
      userId: user._id,
      username: user.username, // Include username
      role: user.role,
      isAdmin,
      doctorId, // Null if not a doctor
      patientId, // Null if not a patient
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
};

// Verify admin status (for frontend checks)
exports.verifyAdmin = async (req, res) => {
  try {
    const admin = await Admin.findOne({ user: req.user.userId });
    if (!admin || req.user.role !== "admin") {
      return res.status(403).json({ isAdmin: false });
    }
    res.json({ isAdmin: true, permissions: admin.permissions });
  } catch (error) {
    res.status(500).json({
      message: "Error verifying admin status",
      error: error.message,
    });
  }
};

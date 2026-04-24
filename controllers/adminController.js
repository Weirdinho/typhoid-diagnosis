const Admin = require("../models/Admin");
const User = require("../models/User");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");

exports.getSystemStats = async (req, res) => {
  try {
    const stats = {
      totalUsers: await User.countDocuments(),
      patients: await Patient.countDocuments(),
      doctors: await Doctor.countDocuments(),
      admins: await Admin.countDocuments(),
      latestUsers: await User.find().sort({ createdAt: -1 }).limit(5),
    };
    res.json(stats);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching stats", error: error.message });
  }
};

exports.manageUser = async (req, res) => {
  try {
    const { action, userId } = req.body;

    switch (action) {
      case "delete":
        await User.findByIdAndDelete(userId);
        break;
      case "disable":
        await User.findByIdAndUpdate(userId, { isActive: false });
        break;
      default:
        return res.status(400).json({ message: "Invalid action" });
    }

    res.json({ message: "Operation successful" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error managing user", error: error.message });
  }
};

exports.getAdminDashboard = async (req, res) => {
  try {
    const admin = await Admin.findOne({ user: req.user.userId }).populate(
      "user"
    );
    if (!admin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    await admin.updateAccess();
    res.json({ admin, lastAccess: admin.lastAccess });
  } catch (error) {
    res
      .status(500) 
      .json({ message: "Error accessing dashboard", error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.params;

    // Log incoming request details
    console.log("DELETE /api/admin/:userId - req.user:", req.user);
    console.log("Requested userId:", userId);
    role = "admin";
    // Verify admin role
    if (!req.user || req.user.role !== "admin") {
      console.warn("Access denied: req.user.role is not admin", req.user);
      return res.status(403).json({ message: "Admin access required" });
    }

    // Prevent deleting self
    if (req.user.userId === userId) {
      return res
        .status(400)
        .json({ message: "Cannot delete your own account" });
    }

    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Handle role-specific cleanup
    if (user.role === "patient") {
      const patient = await Patient.findOne({ user: userId });
      if (patient) {
        // Remove patient from doctor's patients array
        if (patient.assignedDoctor) {
          await Doctor.updateOne(
            { _id: patient.assignedDoctor },
            { $pull: { patients: patient._id } }
          );
        }
        // Delete patient's treatments
        await Treatment.deleteMany({ patient: patient._id });
        // Delete patient profile
        await Patient.deleteOne({ _id: patient._id });
      }
    } else if (user.role === "doctor") {
      const doctor = await Doctor.findOne({ user: userId });
      if (doctor) {
        // Unassign patients assigned to this doctor
        await Patient.updateMany(
          { assignedDoctor: doctor._id },
          { $set: { assignedDoctor: null } }
        );
        // Delete doctor profile
        await Doctor.deleteOne({ _id: doctor._id });
      }
    }

    // Delete the user
    await User.deleteOne({ _id: userId });

    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error in deleteUser:", error);
    res
      .status(500)
      .json({ message: "Error deleting user", error: error.message });
  }
};

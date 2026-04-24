require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const diagnosisRoutes = require("./routes/diagnosisRoutes");
const adminRoutes = require("./routes/adminRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Middleware
app.use(
  cors({
    origin: "http://localhost:4000", // Your frontend URL
    allowedHeaders: ["Authorization", "Content-Type"],
  })
);
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(errorHandler);

// Database connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/diagnosis", diagnosisRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/assignments", assignmentRoutes);

// Serve HTML files
app.get("/", (req, res) => {
  
  res.sendFile(path.join(__dirname, "views", "index.html"));
});

app.get("/auth", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "auth.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});
app.get("/patient-records", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "patient-record.html"));
});

app.get("/input", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "input.html"));
});

app.get("/results", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "results.html"));
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin.html"));
});
app.get("/assignment", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "assignments.html"));
});
app.get("/diagnosis", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "diagnosis.html"));
});
app.get("/treatment-plan", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "treatment-plan.html"));
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

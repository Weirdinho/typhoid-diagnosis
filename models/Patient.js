const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, required: true },
  contact: { type: String },
  assignedDoctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor" },
  symptoms: [{ type: mongoose.Schema.Types.ObjectId, ref: "Symptom" }],
  testResults: [{ type: mongoose.Schema.Types.ObjectId, ref: "TestResult" }],
  diagnoses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Diagnosis" }],
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Patient", patientSchema);

const mongoose = require('mongoose');
const User = require('./User');

const adminSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  permissions: {
    type: [String],
    enum: ['manage_users', 'manage_patients', 'manage_doctors', 'view_analytics'],
    default: ['manage_users', 'view_analytics']
  },
  lastAccess: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Update lastAccess when admin logs in
adminSchema.methods.updateAccess = function() {
  this.lastAccess = Date.now();
  return this.save();
};

module.exports = mongoose.model('Admin', adminSchema);
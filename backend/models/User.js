import mongoose from 'mongoose';

const DEPARTMENTS = [
  'HR',
  'IT',
  'INFORMATION_SECURITY',
  'FINANCE_PROCUREMENT',
  'ADMINISTRATION_FACILITIES'
];

const ROLES = [
  'Employee',
  'Reporting Manager',
  'Department Processor',
  'Department Head',
  'HR Administrator',
  'Knowledge Administrator',
  'System Administrator'
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    passwordHash: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ROLES,
      required: true
    },

    department: {
      type: String,
      enum: DEPARTMENTS,
      required: true
    },

    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    active: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

export { DEPARTMENTS, ROLES };
export default mongoose.model('User', userSchema);

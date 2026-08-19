import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['leave', 'device'],
      required: true
    },

    requestType: {
      type: String
    },

    reason: {
      type: String,
      required: true
    },

    priority: {
      type: String,
      enum: ['Low', 'Normal', 'High'],
      default: 'Normal'
    },

    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending'
    },

    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    decisionBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    decisionNote: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Request', requestSchema);
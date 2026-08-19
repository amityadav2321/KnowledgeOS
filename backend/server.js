import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from './models/User.js';
import Request from './models/Request.js';
import { authenticate, authorize } from './middleware/auth.js';

const app = express();

app.use(
  cors({
    origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
    credentials: false
  })
);

app.use(express.json());

const tokenFor = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      name: user.name
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '8h'
    }
  );

// Health Check
app.get('/api/health', (_, res) => {
  res.json({
    status: 'ok'
  });
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({
    email: req.body.email?.toLowerCase()
  });

  if (
    !user ||
    !(await bcrypt.compare(
      req.body.password || '',
      user.passwordHash
    ))
  ) {
    return res.status(401).json({
      message: 'Invalid email or password'
    });
  }

  res.json({
    token: tokenFor(user),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Current User
app.get('/api/auth/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('-passwordHash');

  res.json(user);
});

// Create Request
app.post(
  '/api/requests',
  authenticate,
  authorize('Employee'),
  async (req, res) => {
    const request = await Request.create({
      ...req.body,
      employee: req.user.id,
      status: 'Pending'
    });

    res.status(201).json(request);
  }
);

// Get Requests
app.get('/api/requests', authenticate, async (req, res) => {
  const filter =
    req.user.role === 'Employee'
      ? { employee: req.user.id }
      : {};

  const requests = await Request.find(filter)
    .populate('employee', 'name email')
    .populate('decisionBy', 'name role')
    .sort({
      createdAt: -1
    });

  res.json(requests);
});

// Approve / Reject Request
app.patch(
  '/api/requests/:id/decision',
  authenticate,
  authorize('Manager', 'Administrator'),
  async (req, res) => {
    const {
      status,
      decisionNote = ''
    } = req.body;

    if (
      !['Approved', 'Rejected'].includes(status)
    ) {
      return res.status(400).json({
        message:
          'Status must be Approved or Rejected'
      });
    }

    const request =
      await Request.findByIdAndUpdate(
        req.params.id,
        {
          status,
          decisionNote,
          decisionBy: req.user.id
        },
        {
          new: true
        }
      )
        .populate('employee', 'name email')
        .populate('decisionBy', 'name role');

    if (!request) {
      return res.status(404).json({
        message: 'Request not found'
      });
    }

    res.json(request);
  }
);

// Error Handler
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: 'Server error'
  });
});

// Environment Variables Check
if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET
) {
  throw new Error(
    'Create backend/.env with MONGODB_URI and JWT_SECRET'
  );
}

// Database Connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    app.listen(
      process.env.PORT || 5000,
      () => {
        console.log(
          'KnowledgeOS API running on port 5000'
        );
      }
    );
  })
  .catch((error) => {
    console.error(
      'MongoDB connection failed:',
      error.message
    );

    process.exit(1);
  });
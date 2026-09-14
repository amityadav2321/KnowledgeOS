import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from './models/User.js';
import Request from './models/Request.js';
import {
  authenticate,
  authorize,
  authorizeAny
} from './middleware/auth.js';

const app = express();

app.use(
  cors({
    origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
    credentials: false
  })
);

app.use(express.json());

/*
|--------------------------------------------------------------------------
| JWT
|--------------------------------------------------------------------------
*/

const tokenFor = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      department: user.department,
      name: user.name
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '8h'
    }
  );

/*
|--------------------------------------------------------------------------
| Health Check
|--------------------------------------------------------------------------
*/

app.get('/api/health', (_, res) => {
  res.json({
    status: 'ok'
  });
});

/*
|--------------------------------------------------------------------------
| Login
|--------------------------------------------------------------------------
*/

app.post('/api/auth/login', async (req, res, next) => {
  try {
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

    if (!user.active) {
      return res.status(403).json({
        message: 'This account is inactive'
      });
    }

    res.json({
      token: tokenFor(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    next(error);
  }
});

/*
|--------------------------------------------------------------------------
| Current User
|--------------------------------------------------------------------------
*/

app.get('/api/auth/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

/*
|--------------------------------------------------------------------------
| Create Request
|--------------------------------------------------------------------------
|
| At this stage only employees create organizational requests.
| The actual intelligent workflow routing will be added in the
| workflow-engine stage.
|
*/

app.post(
  '/api/requests',
  authenticate,
  authorize('Employee'),
  async (req, res, next) => {
    try {
      const request = await Request.create({
        ...req.body,
        employee: req.user.id,
        status: 'Pending'
      });

      res.status(201).json(request);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Get Requests
|--------------------------------------------------------------------------
|
| Employee:
|   sees only their own requests.
|
| Department Processor / Department Head / HR Administrator:
|   sees requests belonging to their department.
|
| Knowledge Administrator / System Administrator:
|   sees organizational requests.
|
| Reporting Manager:
|   temporarily sees organizational requests.
|   Later this will be restricted to direct reports through
|   the workflow engine.
|
*/

app.get(
  '/api/requests',
  authenticate,
  async (req, res, next) => {
    try {
      let filter = {};

      if (req.user.role === 'Employee') {
        filter = {
          employee: req.user.id
        };
      } else if (
        [
          'Department Processor',
          'Department Head',
          'HR Administrator'
        ].includes(req.user.role)
      ) {
        filter = {
          department: req.user.department
        };
      }

      const requests = await Request.find(filter)
        .populate(
          'employee',
          'name email role department'
        )
        .populate(
          'decisionBy',
          'name role department'
        )
        .sort({
          createdAt: -1
        });

      res.json(requests);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Approve / Reject Request
|--------------------------------------------------------------------------
|
| This endpoint is retained temporarily for compatibility with
| the existing frontend.
|
| The proper workflow-stage decision endpoint will replace this
| once the workflow engine is implemented.
|
*/

app.patch(
  '/api/requests/:id/decision',
  authenticate,
  authorizeAny({
    roles: [
      'Reporting Manager',
      'Department Processor',
      'Department Head',
      'HR Administrator',
      'System Administrator'
    ]
  }),
  async (req, res, next) => {
    try {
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

      const request = await Request.findById(
        req.params.id
      );

      if (!request) {
        return res.status(404).json({
          message: 'Request not found'
        });
      }

      /*
       * Department-level protection.
       *
       * System Administrator can access all requests.
       * Other organizational roles should only act on
       * requests belonging to their department.
       */
      if (
        req.user.role !== 'System Administrator' &&
        request.department &&
        request.department !== req.user.department
      ) {
        return res.status(403).json({
          message:
            'You cannot act on a request outside your department'
        });
      }

      request.status = status;
      request.decisionNote = decisionNote;
      request.decisionBy = req.user.id;

      await request.save();

      await request.populate(
        'employee',
        'name email role department'
      );

      await request.populate(
        'decisionBy',
        'name role department'
      );

      res.json(request);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Error Handler
|--------------------------------------------------------------------------
*/

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: 'Server error'
  });
});

/*
|--------------------------------------------------------------------------
| Environment Variables Check
|--------------------------------------------------------------------------
*/

if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET
) {
  throw new Error(
    'Create backend/.env with MONGODB_URI and JWT_SECRET'
  );
}

/*
|--------------------------------------------------------------------------
| Database Connection
|--------------------------------------------------------------------------
*/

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
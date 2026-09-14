import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const accounts = [
  [
    'Aarav Employee',
    'employee@knowledgeos.demo',
    'employee123',
    'Employee',
    'IT'
  ],
  [
    'Meera Manager',
    'manager@knowledgeos.demo',
    'manager123',
    'Reporting Manager',
    'IT'
  ],
  [
    'Priya Admin',
    'admin@knowledgeos.demo',
    'admin123',
    'System Administrator',
    'IT'
  ],
  [
    'Rohan HR',
    'hr@knowledgeos.demo',
    'hr123',
    'HR Administrator',
    'HR'
  ],
  [
    'Neha IT Processor',
    'it.processor@knowledgeos.demo',
    'itprocessor123',
    'Department Processor',
    'IT'
  ],
  [
    'Vikram Security Head',
    'security.head@knowledgeos.demo',
    'securityhead123',
    'Department Head',
    'INFORMATION_SECURITY'
  ],
  [
    'Ananya Knowledge Admin',
    'knowledge@knowledgeos.demo',
    'knowledge123',
    'Knowledge Administrator',
    'HR'
  ]
];

await mongoose.connect(process.env.MONGODB_URI);

for (const [name, email, password, role, department] of accounts) {
  await User.findOneAndUpdate(
    { email },
    {
      name,
      email,
      role,
      department,
      passwordHash: await bcrypt.hash(password, 12),
      active: true
    },
    {
      upsert: true,
      new: true
    }
  );
}

console.log('KnowledgeOS organizational users seeded');

await mongoose.disconnect();

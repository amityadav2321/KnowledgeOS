import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const accounts = [
  [
    'Aarav Employee',
    'employee@knowledgeos.demo',
    'employee123',
    'Employee'
  ],
  [
    'Meera Manager',
    'manager@knowledgeos.demo',
    'manager123',
    'Manager'
  ],
  [
    'Priya Admin',
    'admin@knowledgeos.demo',
    'admin123',
    'Administrator'
  ]
];

await mongoose.connect(process.env.MONGODB_URI);

for (const [name, email, password, role] of accounts) {
  await User.findOneAndUpdate(
    { email },
    {
      name,
      email,
      role,
      passwordHash: await bcrypt.hash(password, 12)
    },
    {
      upsert: true,
      new: true
    }
  );
}

console.log('Demo users seeded');

await mongoose.disconnect();
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const accounts = [
  ['Amit Yadav', 'amit.yadav@knowledgeos.demo', 'employee123', 'Employee', 'IT'],
  ['Akshay Aute', 'akshay.aute@knowledgeos.demo', 'employee123', 'Employee', 'IT'],
  ['Abhijit Bamdale', 'abhijit.bamdale@knowledgeos.demo', 'employee123', 'Employee', 'IT'],
  ['Meera Manager', 'manager@knowledgeos.demo', 'manager123', 'Reporting Manager', 'IT'],
  ['Priya Admin', 'admin@knowledgeos.demo', 'admin123', 'System Administrator', 'IT'],
  ['Rohan HR', 'hr@knowledgeos.demo', 'hr123', 'HR Administrator', 'HR'],
  ['Neha IT Processor', 'it.processor@knowledgeos.demo', 'itprocessor123', 'Department Processor', 'IT'],
  ['Vikram Security Head', 'security.head@knowledgeos.demo', 'securityhead123', 'Department Head', 'INFORMATION_SECURITY'],
  ['Sameer Security Processor', 'security.processor@knowledgeos.demo', 'securityprocessor123', 'Department Processor', 'INFORMATION_SECURITY'],
  ['Kabir Finance Processor', 'finance.processor@knowledgeos.demo', 'financeprocessor123', 'Department Processor', 'FINANCE_PROCUREMENT'],
  ['Nisha Finance Head', 'finance.head@knowledgeos.demo', 'financehead123', 'Department Head', 'FINANCE_PROCUREMENT'],
  ['Arjun Facilities Processor', 'facilities.processor@knowledgeos.demo', 'facilitiesprocessor123', 'Department Processor', 'ADMINISTRATION_FACILITIES'],
  ['Isha Facilities Head', 'facilities.head@knowledgeos.demo', 'facilities.head@knowledgeos.demo', 'Department Head', 'ADMINISTRATION_FACILITIES'],
  ['Ananya Knowledge Admin', 'knowledge@knowledgeos.demo', 'knowledge123', 'Knowledge Administrator', 'HR']
];

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/knowledgeos';
await mongoose.connect(mongoUri);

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
    { upsert: true, new: true }
  );
}

const manager = await User.findOne({ email: 'manager@knowledgeos.demo' });
await User.updateMany({ role: 'Employee' }, { $set: { manager: manager?._id || null } });

console.log('KnowledgeOS organizational users seeded');
await mongoose.disconnect();

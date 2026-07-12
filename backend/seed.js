require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const User = require('./models/User');
const Subject = require('./models/Subject');
const Attendance = require('./models/Attendance');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const InternalMark = require('./models/InternalMark');
const Fine = require('./models/Fine');
const Leave = require('./models/Leave');

async function seed() {
  await connectDB();
  console.log('🌱 Seeding sample data...');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Subject.deleteMany({}),
    Attendance.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    InternalMark.deleteMany({}),
    Fine.deleteMany({}),
    Leave.deleteMany({}),
  ]);

  const DEPT = 'CSE';
  const YEAR = 2;
  const SECTION = 'A';

  // ---- Users ----
  const principal = await User.create({
    name: 'Dr. R. Principal',
    email: 'principal@college.edu',
    password: 'password123',
    role: 'principal',
  });

  const hod = await User.create({
    name: 'Dr. S. HOD',
    email: 'hod.cse@college.edu',
    password: 'password123',
    role: 'hod',
    department: DEPT,
  });

  const faculty = await User.create({
    name: 'Prof. K. Faculty',
    email: 'faculty1@college.edu',
    password: 'password123',
    role: 'faculty',
    department: DEPT,
  });

  const admin = await User.create({
    name: 'Office Admin',
    email: 'admin@college.edu',
    password: 'password123',
    role: 'admin',
    department: DEPT,
  });

  const students = [];
  for (let i = 1; i <= 6; i++) {
    const s = await User.create({
      name: `Student ${i}`,
      email: `student${i}@college.edu`,
      password: 'password123',
      role: i === 1 ? 'cr' : 'student', // student1 is CR
      department: DEPT,
      year: YEAR,
      section: SECTION,
      rollNumber: `CSE2A${String(i).padStart(3, '0')}`,
      parentEmail: `parent${i}@example.com`,
    });
    students.push(s);
  }

  // ---- Subjects ----
  const subject1 = await Subject.create({
    name: 'Data Structures',
    code: 'CS201',
    department: DEPT,
    year: YEAR,
    section: SECTION,
    faculty: faculty._id,
  });

  const subject2 = await Subject.create({
    name: 'Database Management Systems',
    code: 'CS202',
    department: DEPT,
    year: YEAR,
    section: SECTION,
    faculty: faculty._id,
  });

  // ---- Attendance (last 10 days, subject1) ----
  const today = new Date();
  for (let day = 0; day < 10; day++) {
    const date = new Date(today);
    date.setDate(date.getDate() - day);
    for (const student of students) {
      const random = Math.random();
      const status = random < 0.8 ? 'present' : random < 0.9 ? 'late' : 'absent';
      await Attendance.create({ student: student._id, subject: subject1._id, date, status, markedBy: faculty._id });
    }
  }

  // ---- Assignment + Submissions ----
  const assignment = await Assignment.create({
    subject: subject1._id,
    title: 'Linked List Implementation',
    description: 'Implement singly and doubly linked lists in C++.',
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    department: DEPT,
    year: YEAR,
    section: SECTION,
    createdBy: faculty._id,
  });

  for (const student of students) {
    const rand = Math.random();
    await Submission.create({
      assignment: assignment._id,
      student: student._id,
      status: rand < 0.6 ? 'submitted' : 'pending',
      submittedAt: rand < 0.6 ? new Date() : null,
    });
  }

  // ---- Internal Marks ----
  for (const student of students) {
    await InternalMark.create({
      student: student._id,
      subject: subject1._id,
      examName: 'Internal 1',
      marksObtained: Math.floor(Math.random() * 40) + 40,
      maxMarks: 100,
    });
  }

  // ---- Fine ----
  await Fine.create({
    student: students[2]._id,
    reason: 'uniform',
    description: 'Not wearing ID card',
    amount: 100,
    issuedBy: faculty._id,
  });

  // ---- Leave ----
  await Leave.create({
    student: students[3]._id,
    leaveType: 'sick',
    fromDate: new Date(),
    toDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    reason: 'Fever and viral infection',
    aiRecommendation: { label: 'Recommended to Approve', details: { reason: 'Healthy attendance record' } },
  });

  console.log('✅ Seed data created successfully!');
  console.log('\n--- Login Credentials (password: password123 for all) ---');
  console.log('Principal:', principal.email);
  console.log('HOD:', hod.email);
  console.log('Faculty:', faculty.email);
  console.log('Admin/Office:', admin.email);
  console.log('CR:', students[0].email);
  students.slice(1).forEach((s) => console.log('Student:', s.email));

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

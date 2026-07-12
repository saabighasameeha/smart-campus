require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/subjects', require('./routes/subjectRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/attendance-sessions', require('./routes/attendanceSessionRoutes'));
app.use('/api/assignments', require('./routes/assignmentRoutes'));
app.use('/api/assignment-collection', require('./routes/assignmentCollectionRoutes'));
app.use('/api/fines', require('./routes/fineRoutes'));
app.use('/api/leaves', require('./routes/leaveRoutes'));
app.use('/api/internal-marks', require('./routes/internalMarkRoutes'));
app.use('/api/digital-twin', require('./routes/digitalTwinRoutes'));

app.get('/', (req, res) => {
  res.json({ message: 'AI Smart Campus Management System API is running 🚀' });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'healthy', timestamp: new Date() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

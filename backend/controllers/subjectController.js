const Subject = require('../models/Subject');

// @route POST /api/subjects
exports.createSubject = async (req, res, next) => {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json({ success: true, subject });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/subjects?department=&year=&section=
exports.getSubjects = async (req, res, next) => {
  try {
    const { department, year, section, faculty } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (year) filter.year = year;
    if (section) filter.section = section;
    if (faculty) filter.faculty = faculty;

    const subjects = await Subject.find(filter).populate('faculty', 'name email');
    res.json({ success: true, subjects });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/subjects/:id
exports.updateSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, subject });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/subjects/:id
exports.deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, message: 'Subject deleted' });
  } catch (err) {
    next(err);
  }
};

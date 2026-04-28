import express from 'express';
import Exam from '../models/Exam.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// @desc    Get all exams for a user
// @route   GET /api/exams
router.get('/', async (req, res) => {
  try {
    const exams = await Exam.find({ userId: req.user }).populate('subjectId');
    res.json(exams);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Create an exam
// @route   POST /api/exams
router.post('/', async (req, res) => {
  try {
    const { title, subjectId, examDate, syllabus, confidenceLevel, studiedHours } = req.body;
    
    const exam = await Exam.create({
      userId: req.user,
      title,
      subjectId,
      examDate,
      syllabus,
      confidenceLevel,
      studiedHours,
    });
    
    // Fetch with populated subject
    const populatedExam = await Exam.findById(exam._id).populate('subjectId');
    res.status(201).json(populatedExam);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @desc    Update an exam
// @route   PUT /api/exams/:id
router.put('/:id', async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (exam.userId.toString() !== req.user.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updatedExam = await Exam.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('subjectId');
    res.json(updatedExam);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Delete an exam
// @route   DELETE /api/exams/:id
router.delete('/:id', async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (exam.userId.toString() !== req.user.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await exam.deleteOne();
    res.json({ message: 'Exam removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;

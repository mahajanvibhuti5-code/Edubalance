import express from 'express';
import Subject from '../models/Subject.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // All routes below are protected

// @desc    Get all subjects for the logged in user
// @route   GET /api/subjects
router.get('/', async (req, res) => {
  try {
    const subjects = await Subject.find({ userId: req.user });
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Create a new subject
// @route   POST /api/subjects
router.post('/', async (req, res) => {
  try {
    const { name, isBacklog, examDate, topics } = req.body;
    
    const subject = await Subject.create({
      userId: req.user,
      name,
      isBacklog,
      examDate,
      topics
    });

    res.status(201).json(subject);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Delete a subject
// @route   DELETE /api/subjects/:id
router.delete('/:id', async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (subject.userId.toString() !== req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await subject.deleteOne();
    res.json({ message: 'Subject removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Update a subject
// @route   PUT /api/subjects/:id
router.put('/:id', async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (subject.userId.toString() !== req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updatedSubject = await Subject.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(updatedSubject);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;

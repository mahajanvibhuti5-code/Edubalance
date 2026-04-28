import express from 'express';
import Assignment from '../models/Assignment.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // All routes below are protected

// @desc    Get all assignments for the logged in user
// @route   GET /api/assignments
router.get('/', async (req, res) => {
  try {
    const assignments = await Assignment.find({ userId: req.user }).populate('subjectId', 'name');
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Create a new assignment
// @route   POST /api/assignments
router.post('/', async (req, res) => {
  try {
    const { subjectId, title, deadline, estimatedHours, status } = req.body;
    
    const assignment = await Assignment.create({
      userId: req.user,
      subjectId,
      title,
      deadline,
      estimatedHours,
      status
    });

    const populatedAssignment = await assignment.populate('subjectId', 'name');
    res.status(201).json(populatedAssignment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Update an assignment
// @route   PUT /api/assignments/:id
router.put('/:id', async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (assignment.userId.toString() !== req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updatedAssignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('subjectId', 'name');
    
    res.json(updatedAssignment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Delete an assignment
// @route   DELETE /api/assignments/:id
router.delete('/:id', async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (assignment.userId.toString() !== req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await assignment.deleteOne();
    res.json({ message: 'Assignment removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;

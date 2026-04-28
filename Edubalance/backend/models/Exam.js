import mongoose from 'mongoose';

const examSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  title: { type: String, required: true },
  examDate: { type: Date, required: true },
  syllabus: { type: String }, // Optional syllabus/topics
  status: { type: String, enum: ['Upcoming', 'Completed'], default: 'Upcoming' },
  confidenceLevel: { type: String, enum: ['Needs Review', 'Confident', 'Very Ready'], default: 'Needs Review' },
  studiedHours: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Exam', examSchema);

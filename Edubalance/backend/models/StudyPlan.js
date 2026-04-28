import mongoose from 'mongoose';

const studyPlanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  planType: { type: String, enum: ['Weekly', 'Backlog Revision', 'Daily'], default: 'Weekly' },
  schedule: { type: mongoose.Schema.Types.Mixed, required: true }, // Store AI generated JSON schedule
}, { timestamps: true });

export default mongoose.model('StudyPlan', studyPlanSchema);

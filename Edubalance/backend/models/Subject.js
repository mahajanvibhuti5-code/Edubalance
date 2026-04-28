import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  isBacklog: { type: Boolean, default: false },
  examDate: { type: Date }, // Relevant mostly for backlog
  topics: [{ type: String }],
}, { timestamps: true });

export default mongoose.model('Subject', subjectSchema);

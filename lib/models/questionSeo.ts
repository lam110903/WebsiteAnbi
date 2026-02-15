import mongoose, { Schema, Document } from 'mongoose';

export interface IQuestionSeo extends Document {
  question: string;
  answer: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSeoSchema: Schema = new Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { collection: 'questionsSeo' });

export default mongoose.models.QuestionSeo || mongoose.model<IQuestionSeo>('QuestionSeo', QuestionSeoSchema);

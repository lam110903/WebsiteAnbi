import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  title: string;
  content: string;
  link?: string | null;
  isRead?: boolean;
  recipientIds?: string[] | 'all';
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    title: { type: String, required: true, maxlength: 100 },
    content: { type: String, required: true, maxlength: 1000 },
    link: { type: String, default: null, validate: {
      validator: (v: string) => !v || /^https?:\/\/.+/.test(v),
      message: 'Link phải là URL hợp lệ'
    }},
    isRead: { type: Boolean, default: false },
    recipientIds: { 
      type: Schema.Types.Mixed,
      default: 'all',
      validate: {
        validator: (v: any) => v === 'all' || (Array.isArray(v) && v.length > 0),
        message: 'recipientIds phải là "all" hoặc một mảng UID khác rỗng'
      }
    },
  },
  { timestamps: true }
);

export default mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);

import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const attachmentSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    module: { type: String, required: true, lowercase: true },
    recordId: { type: String, required: true },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    provider: { type: String, enum: ['local', 's3'], default: 'local' },
    storageKey: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

attachmentSchema.index({ companyId: 1, module: 1, recordId: 1 });

export default registerModel('Attachment', attachmentSchema, 'attachments');

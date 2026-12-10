const mongoose = require('mongoose');

const { Schema } = mongoose;

// A friend's answer to a prompt about a user, submitted through that user's
// public vouch link. Nothing shows on a profile until the user approves it.
const vouchSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    friendName: { type: String, required: true, trim: true, maxlength: 40 },
    relation: { type: String, trim: true, maxlength: 30, default: 'Friend' },
    prompt: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true, maxlength: 300 },
    status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vouch', vouchSchema);

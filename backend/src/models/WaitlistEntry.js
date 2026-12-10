const mongoose = require('mongoose');

const { Schema } = mongoose;

// A pre-launch waitlist signup from the website's "Say hello" form.
const waitlistEntrySchema = new Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    source: { type: String, trim: true, default: 'website' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WaitlistEntry', waitlistEntrySchema);

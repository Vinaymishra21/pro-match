const mongoose = require('mongoose');

const { Schema } = mongoose;

// A pre-launch "Founding pass" bought on the website, keyed by phone number.
// Lifecycle: created (order opened) → paid (Razorpay confirmed) → claimed (the
// phone logged in and Pro was granted). refunded = money returned, never claims.
const preOrderSchema = new Schema(
  {
    phone: { type: String, required: true, index: true }, // canonical "+91XXXXXXXXXX", same as User.phone
    name: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    city: { type: String, trim: true, default: '' },
    profession: { type: String, trim: true, default: '' },

    orderId: { type: String, required: true, unique: true },
    paymentId: { type: String, default: '' },
    amountInr: { type: Number, required: true },
    proDays: { type: Number, required: true }, // frozen at purchase time

    status: { type: String, enum: ['created', 'paid', 'claimed', 'refunded'], default: 'created', index: true },
    paidAt: Date,
    claimedAt: Date,
    claimedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PreOrder', preOrderSchema);

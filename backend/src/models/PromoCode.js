const mongoose = require('mongoose');

const { Schema } = mongoose;

const toJSON = {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    delete ret._id;
    return ret;
  }
};

// A discount code applied at checkout. `kind` is 'percent' (value = 0–100) or
// 'flat' (value = INR off). Admin-managed; the discount is computed server-side.
const promoCodeSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    kind: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: 0 },
    // What it can be used on. 'pro' subscriptions, 'credits' packs, or 'all'.
    appliesTo: { type: String, enum: ['pro', 'credits', 'all'], default: 'pro' },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null }, // null = no expiry
    maxRedemptions: { type: Number, default: null }, // null = unlimited
    redeemedCount: { type: Number, default: 0 }
  },
  { timestamps: true, toJSON, toObject: toJSON }
);

module.exports = mongoose.model('PromoCode', promoCodeSchema);

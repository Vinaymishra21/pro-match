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

// One row per time a promo code is actually redeemed (at grant time), so the
// admin can see WHO used each code (and the profiles), when, and for how much.
const promoRedemptionSchema = new Schema(
  {
    promo: { type: Schema.Types.ObjectId, ref: 'PromoCode', required: true, index: true },
    code: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['pro', 'credits'], default: 'pro' },
    amountInr: { type: Number, default: 0 }, // final amount charged after discount
    discountInr: { type: Number, default: 0 }
  },
  { timestamps: true, toJSON, toObject: toJSON }
);

module.exports = mongoose.model('PromoRedemption', promoRedemptionSchema);

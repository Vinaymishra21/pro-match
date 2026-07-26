const mongoose = require('mongoose');

const { Schema } = mongoose;

// Admin-curated mapping of a free-text role label → canonical world. When an
// admin sorts an "Other" label into a world, this row makes every FUTURE user
// who types that same label auto-resolve to the world (see updateProfession).
const professionAliasSchema = new Schema(
  {
    label: { type: String, required: true, unique: true, lowercase: true, trim: true },
    world: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProfessionAlias', professionAliasSchema);

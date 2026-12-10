const mongoose = require('mongoose');

const { Schema } = mongoose;

const toJSON = {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    delete ret._id;
    delete ret.passwordHash;
    return ret;
  }
};

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    emailVerified: { type: Boolean, default: false },
    phone: { type: String, trim: true, unique: true, sparse: true },
    passwordHash: { type: String, default: '' },

    // Profile
    profession: { type: String, default: '', trim: true },
    bio: { type: String, default: '' },
    age: { type: Number, default: null, min: 18, max: 80 },
    // Date of birth (source of truth for age; age is derived + stored for the
    // discovery age filter). Collected at onboarding, enforced 18+.
    dob: { type: Date, default: null },
    location: { type: String, default: '' },
    // Self identity + who they want to be matched with.
    gender: { type: String, default: '' }, // e.g. 'Man', 'Woman', 'Non-binary', …
    // Genders this user wants to see. Empty = open to everyone.
    genderPreference: { type: [String], default: [] },
    // Age range this user wants to see [min, max]. Empty = no preference.
    agePreference: { type: [Number], default: [] },
    lookingFor: { type: String, default: '' },
    // Max distance preference label (legacy display string, kept for back-compat).
    maxDistance: { type: String, default: '' },
    // Real max-distance radius in kilometers for discovery. null = no hard cap
    // (deck is simply sorted nearest-first).
    maxDistanceKm: { type: Number, default: null },
    // Precise GPS position as a GeoJSON Point ([lng, lat]) for nearest-first
    // discovery. The whole subdocument defaults to undefined — NOT {} or [0,0] —
    // so location-less users carry no geo field at all and are safely skipped by
    // the 2dsphere index (a doc with a malformed/empty point would break index
    // inserts; a missing field is simply not indexed).
    geo: {
      type: new Schema(
        {
          type: { type: String, enum: ['Point'], default: 'Point' },
          coordinates: { type: [Number], default: undefined } // [lng, lat]
        },
        { _id: false }
      ),
      default: undefined
    },

    // Additional profile facts.
    height: { type: String, default: '' }, // e.g. "5'9\" (175 cm)"
    languages: { type: [String], default: [] },
    religion: { type: String, default: '' },

    // User-selected prompts: [{ prompt, answer }]. Replaces the fixed set.
    customPrompts: {
      type: [
        {
          prompt: { type: String, default: '' },
          answer: { type: String, default: '' }
        }
      ],
      default: []
    },
    education: { type: String, default: '' },
    company: { type: String, default: '' },
    jobTitle: { type: String, default: '' },
    headline: { type: String, default: '' },
    interests: { type: [String], default: [] },
    photos: { type: [String], default: [] },
    drinking: { type: String, default: '' },
    smoking: { type: String, default: '' },
    workout: { type: String, default: '' },
    pets: { type: String, default: '' },
    professionWhy: { type: String, default: '' },
    professionLoveLevel: { type: String, default: '' },
    firstDateIdea: { type: String, default: '' },
    weekendVibe: { type: String, default: '' },

    // Expo push token (Phase 1.5)
    pushToken: { type: String, default: '' },

    // Safety: users this person has blocked. Blocking is one-directional in
    // intent but hides BOTH ways (neither sees the other in discovery/matches).
    blockedUsers: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], default: [] },

    // Opt-in safety controls (default off — users turn them on in Settings).
    //  - verifiedOnlyMessages: only profession-verified users may message me.
    //  - messageFirst: in my matches, the other person can't open the chat until
    //    I send the first message (Bumble-style; lets women control first contact).
    safety: {
      verifiedOnlyMessages: { type: Boolean, default: false },
      messageFirst: { type: Boolean, default: false }
    },

    // Account state: deactivated accounts are hidden everywhere but recoverable
    // (logging back in reactivates). Deletion is a separate, permanent action.
    isDeactivated: { type: Boolean, default: false, index: true },
    deactivatedAt: { type: Date, default: null },

    // Moderation ban (admin-only). Unlike isDeactivated this is NOT reversible by
    // the user — logging back in does not lift it, and auth is refused while set.
    isBanned: { type: Boolean, default: false, index: true },
    bannedAt: { type: Date, default: null },

    // Profession verification (Phase 1.2/2). professionVerified is the trust
    // badge — now only set true by admin approval (see verificationStatus), never
    // self-serve. verificationStatus tracks the request lifecycle.
    professionVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['none', 'pending', 'verified', 'rejected'],
      default: 'none'
    },

    // Moderation signals.
    // Shadow ban: the user keeps using the app but is hidden from everyone else
    // (discovery + who-likes-you). Used for auto-actions so abusers don't
    // immediately know to make a new account.
    isShadowBanned: { type: Boolean, default: false, index: true },
    shadowBannedAt: { type: Date, default: null },
    // Count of blocked-content attempts (chat/profile); escalates to shadow ban.
    spamStrikes: { type: Number, default: 0 },
    // Set when an automated signal (e.g. duplicate photo) needs a human look.
    flaggedForReview: { type: Boolean, default: false },
    flagReason: { type: String, default: '' },

    // Admin/moderation access (for the admin dashboard). Off for normal users.
    isAdmin: { type: Boolean, default: false },

    // Monetization (Phase 2)
    tier: { type: String, enum: ['free', 'pro'], default: 'free' },
    proExpiresAt: { type: Date, default: null },
    credits: { type: Number, default: 0, min: 0 },
    // Lifetime count of swipe-undos used. Free users get 1 total; Pro unlimited.
    undosUsed: { type: Number, default: 0, min: 0 },

    // Weekly cross-profession discovery tracker. `weekStart` is the Monday of the
    // week these unlocks belong to; it auto-resets when a new week begins.
    professionUnlocks: {
      weekStart: { type: Date, default: null },
      professions: { type: [String], default: [] }
    },

    // Weekly Super Like allowance usage (same Monday-reset model as unlocks).
    superLikeUsage: {
      weekStart: { type: Date, default: null },
      count: { type: Number, default: 0 }
    },

    // Weekly Boost allowance usage.
    boostUsage: {
      weekStart: { type: Date, default: null },
      count: { type: Number, default: 0 }
    },

    // Active Boost/Spotlight window — while this is in the future the user is
    // floated to the front of other people's decks.
    boostExpiresAt: { type: Date, default: null },

    // --- Cold-start growth (referrals + welcome boost) --------------------
    // This user's own shareable invite code (generated lazily on first need).
    referralCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    // Who invited this user (set once at signup if they entered a code).
    referredBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    // Guards the one-time referral payout (granted when this user completes
    // their profile, so an empty throwaway account never earns a referrer credits).
    referralRewarded: { type: Boolean, default: false },
    // Guards the one-time welcome boost (granted when the profile first becomes
    // discoverable, so the boost window isn't wasted during onboarding).
    welcomeBoostGranted: { type: Boolean, default: false },

    // --- Friend vouches ----------------------------------------------------
    // Code in this user's public "write about me" link (generated lazily).
    vouchCode: { type: String, unique: true, sparse: true, trim: true },
    // Approved vouches shown on the profile (max 3; pending ones live in Vouch).
    vouches: {
      type: [
        {
          vouchId: { type: Schema.Types.ObjectId, ref: 'Vouch' },
          friendName: String,
          relation: String,
          prompt: String,
          answer: String
        }
      ],
      default: []
    }
  },
  { timestamps: true, toJSON, toObject: toJSON }
);

// Geospatial index for $geoNear discovery. 2dsphere skips documents that lack
// the geo field entirely (see the `geo` default above), so users without
// coordinates neither break the index nor appear at [0,0].
userSchema.index({ geo: '2dsphere' });
// Hot paths: the profession deck filter and the "who blocked me" lookup.
userSchema.index({ profession: 1, age: 1 });
userSchema.index({ blockedUsers: 1 });

module.exports = mongoose.model('User', userSchema);

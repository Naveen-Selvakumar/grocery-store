import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  comment: {
    type: String,
    required: true,
    maxlength: 1000
  },
  // New media fields
  photos: [{
    url: String,
    filename: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  videos: [{
    url: String,
    filename: String,
    duration: Number, // in seconds
    uploadedAt: { type: Date, default: Date.now }
  }],
  verified: {
    type: Boolean,
    default: false // Will be true if user has purchased the product
  },
  verifiedPurchase: {
    type: Boolean,
    default: false // True if review is from verified purchase
  },
  purchaseDate: {
    type: Date // Date when the product was purchased
  },
  helpful: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  }],
  helpfulCount: {
    type: Number,
    default: 0
  },
  // Additional review metadata
  pros: [String], // Array of pros mentioned
  cons: [String], // Array of cons mentioned
  wouldRecommend: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Compound index to ensure one review per user per product
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

const Review = mongoose.model("Review", reviewSchema);

export default Review;

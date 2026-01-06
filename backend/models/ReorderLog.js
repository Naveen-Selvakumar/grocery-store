import mongoose from "mongoose";

/**
 * REORDER LOG SCHEMA
 * Tracks reorder events for analytics and AI prediction improvements
 * This helps us understand:
 * - How frequently users reorder the same products
 * - What quantities they typically order
 * - Seasonal patterns in purchases
 */
const reorderLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
    index: true
  },
  
  productName: {
    type: String,
    required: true
  },
  
  // Original order that triggered the reorder
  originalOrder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true
  },
  
  // Predicted quantity from AI model
  predictedQuantity: {
    type: mongoose.Types.Decimal128,
    required: true
  },
  
  // Actual quantity user reordered with
  actualQuantity: {
    type: mongoose.Types.Decimal128,
    required: true
  },
  
  // Whether prediction was accurate (within 10% margin)
  predictionAccuracy: {
    type: String,
    enum: ['accurate', 'under-predicted', 'over-predicted'],
    description: 'Helps us improve predictions over time'
  },
  
  // Unit type (kg or count)
  quantityType: {
    type: String,
    enum: ['kg', 'count'],
    required: true
  },
  
  // When the reorder was placed
  reorderDate: {
    type: Date,
    default: Date.now
  },
  
  // Days since last purchase of this product
  daysSinceLastPurchase: {
    type: Number,
    description: 'Used to detect seasonal patterns'
  }
}, { timestamps: true });

// Index for efficient queries
reorderLogSchema.index({ user: 1, product: 1, reorderDate: -1 });
reorderLogSchema.index({ product: 1, reorderDate: -1 });

export default mongoose.model("ReorderLog", reorderLogSchema);

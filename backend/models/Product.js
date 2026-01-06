import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  actualPrice: { type: Number }, // Original price before discount
  discount: { type: Number, default: 0 }, // Discount percentage
  price: { type: Number, required: true }, // Final price after discount
  
  // **GROCERY STORE SPECIFIC FIELDS**
  // Grocery Category: Fruits, Vegetables, Grains, Packaged Items
  groceryCategory: {
    type: String,
    enum: ['Fruits', 'Vegetables', 'Grains', 'Packaged Items'],
    required: true,
    description: 'Category of grocery product'
  },
  
  // Unit Type: either "kg" (weight-based) or "count" (integer-based)
  unitType: {
    type: String,
    enum: ['kg', 'count'],
    required: true,
    default: 'count',
    description: 'kg for weight-based products (fruits, vegetables), count for packaged goods'
  },
  
  // Price per unit (per kg or per item)
  pricePerUnit: {
    type: Number,
    required: true,
    description: 'Price per kg or per item based on unitType'
  },
  
  // Available stock (integer quantity)
  availableStock: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  
  // Store name where product is available
  storeName: {
    type: String,
    required: true,
    description: 'Name of the store selling this product'
  },
  
  // Legacy fields (kept for backwards compatibility with toy/pet store)
  category: {
    type: String,
    deprecated: true
  },
  ageGroup: { 
    type: String,
    deprecated: true
  },
  playCategory: {
    type: String,
    deprecated: true
  },
  batteryType: {
    type: String,
    deprecated: true
  },
  material: {
    type: [String],
    deprecated: true
  },
  totalStock: { type: Number, default: 0 },
  imageUrl: String,
  inStock: { type: Boolean, default: true },
  popularity: { type: Number, default: 0 },
  
  // Review statistics
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  ratingDistribution: {
    5: { type: Number, default: 0 },
    4: { type: Number, default: 0 },
    3: { type: Number, default: 0 },
    2: { type: Number, default: 0 },
    1: { type: Number, default: 0 }
  }
}, { timestamps: true });

// **VALIDATION MIDDLEWARE**: Ensure quantity types match unitType
productSchema.pre('save', function(next) {
  if (this.unitType === 'kg' && !Number.isInteger(this.availableStock)) {
    // For kg products, availableStock should be integer (number of kg units stored)
    this.availableStock = Math.floor(this.availableStock);
  }
  if (this.unitType === 'count' && !Number.isInteger(this.availableStock)) {
    // For count products, ensure integer
    this.availableStock = Math.floor(this.availableStock);
  }
  next();
});

const Product = mongoose.model("Product", productSchema);

export default Product;

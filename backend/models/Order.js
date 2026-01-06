import mongoose from "mongoose";

// **ORDER ITEM SCHEMA** - Stores product information at purchase time
const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product"
  },
  productName: {
    type: String,
    required: true,
    description: 'Product name snapshot at purchase time'
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    description: 'Reference to product for future predictions'
  },
  quantity: {
    type: mongoose.Types.Decimal128,
    required: true,
    description: 'Can be decimal for kg products or integer for count'
  },
  quantityType: {
    type: String,
    enum: ['kg', 'count'],
    required: true,
    description: 'Unit type of quantity (kg or count)'
  },
  priceAtPurchase: {
    type: Number,
    required: true,
    description: 'Price per unit at the time of purchase'
  },
  totalItemPrice: {
    type: Number,
    required: true,
    description: 'quantity * priceAtPurchase'
  },
  imageUrl: String
}, { _id: false });

// **MAIN ORDER SCHEMA**
const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  userName: {
    type: String,
    required: true,
    description: 'User name at purchase time for display'
  },
  
  // **GROCERY STORE SPECIFIC FIELDS**
  // Store information at purchase time
  purchasedStoreName: {
    type: String,
    required: true,
    description: 'Name of the store where products were purchased'
  },
  
  // Updated order items structure with quantity type support
  items: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator: function(v) {
        return v && v.length > 0;
      },
      message: 'Order must contain at least one item'
    }
  },
  
  // Backwards compatible products field (deprecated in favor of items)
  products: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
      },
      name: {
        type: String,
        required: true
      },
      price: {
        type: Number,
        required: true
      },
      imageUrl: String,
      quantity: {
        type: Number,
        required: true,
        default: 1
      }
    }
  ],
  
  totalAmount: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed"],
    default: "Pending"
  },
  
  // Renamed from deliveryStatus for clarity
  orderStatus: {
    type: String,
    enum: ["Processing", "Shipped", "Delivered", "Cancelled"],
    default: "Processing"
  },
  
  deliveryStatus: {
    type: String,
    enum: ["Processing", "Shipped", "Delivered", "Cancelled"],
    default: "Processing"
  },
  
  paymentResult: {
    paypalOrderId: String,
    status: String,
    email: String
  },
  
  // Purchase date and time
  purchaseDate: {
    type: Date,
    default: Date.now,
    description: 'Exact date and time of purchase'
  },
  
  paidAt: Date
}, { timestamps: true });

// **INDEX FOR QUERY OPTIMIZATION**
orderSchema.index({ user: 1, purchaseDate: -1 }); // For fetching user orders sorted by date
orderSchema.index({ user: 1, 'items.productId': 1 }); // For finding orders containing a specific product

export default mongoose.model("Order", orderSchema);

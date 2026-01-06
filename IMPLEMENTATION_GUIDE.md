# 🛒 Grocery Store MERN - Complete Implementation Guide

## Overview
This document outlines the complete implementation of product quantity logic, order management, purchase history, and AI-based smart reorder functionality for the Grocery Store application.

---

## 📋 Table of Contents
1. [Database Schemas](#database-schemas)
2. [Backend API Endpoints](#backend-api-endpoints)
3. [AI Quantity Prediction](#ai-quantity-prediction)
4. [Frontend Components](#frontend-components)
5. [Usage Examples](#usage-examples)
6. [Configuration & Setup](#configuration--setup)

---

## Database Schemas

### 1. Product Schema (Updated)
**File:** `backend/models/Product.js`

**New Fields:**
```javascript
{
  unitType: "kg" | "count"  // Required
  pricePerUnit: Number      // Required
  availableStock: Number    // Required
  storeName: String         // Required (store location)
}
```

**Validation Rules:**
- `unitType === "kg"`: Allows decimal quantities (e.g., 0.5 kg, 2.75 kg)
- `unitType === "count"`: Only integer quantities (e.g., 1, 5, 10)
- Stock is stored as integer (number of kg units or items)

**Example Product:**
```javascript
{
  name: "Basmati Rice",
  category: "Grains",
  unitType: "kg",
  pricePerUnit: 50,
  availableStock: 100,
  storeName: "Fresh Mart - Downtown",
  description: "Premium basmati rice",
  imageUrl: "/uploads/rice.jpg"
}
```

---

### 2. Order Schema (Redesigned)
**File:** `backend/models/Order.js`

**Structure:**
```javascript
{
  user: ObjectId,
  userName: String,
  purchasedStoreName: String,
  items: [
    {
      product: ObjectId,
      productName: String,
      productId: ObjectId,
      quantity: Decimal128,           // Can be 2.5 kg or 5 items
      quantityType: "kg" | "count",
      priceAtPurchase: Number,
      totalItemPrice: Number,
      imageUrl: String
    }
  ],
  totalAmount: Number,
  paymentStatus: "Pending" | "Paid" | "Failed",
  orderStatus: "Processing" | "Shipped" | "Delivered" | "Cancelled",
  purchaseDate: Date,
  paidAt: Date,
  paymentResult: {
    paypalOrderId: String,
    status: String,
    email: String
  }
}
```

**Indexes for Performance:**
```javascript
orderSchema.index({ user: 1, purchaseDate: -1 });
orderSchema.index({ user: 1, 'items.productId': 1 });
```

---

### 3. ReorderLog Schema
**File:** `backend/models/ReorderLog.js`

Tracks reorder events for analytics and prediction improvement:
```javascript
{
  user: ObjectId,
  product: ObjectId,
  productName: String,
  originalOrder: ObjectId,
  predictedQuantity: Decimal128,
  actualQuantity: Decimal128,
  predictionAccuracy: "accurate" | "under-predicted" | "over-predicted",
  quantityType: "kg" | "count",
  reorderDate: Date,
  daysSinceLastPurchase: Number
}
```

---

## Backend API Endpoints

### Authentication
All endpoints require `authMiddleware` (Bearer token in Authorization header)

---

### Order Endpoints

#### 1. **Create Order**
```
POST /api/orders
Content-Type: application/json

Body:
{
  "products": [
    {
      "product": "603f7a1b1d1e8c001f8c4d6f",
      "quantity": 2.5              // For kg products
    },
    {
      "product": "603f7a1b1d1e8c001f8c4d70",
      "quantity": 3                // For count products
    }
  ],
  "totalAmount": 1500,
  "purchasedStoreName": "Fresh Mart - Downtown"
}

Response (201):
{
  "_id": "603f7a1b1d1e8c001f8c4d71",
  "user": "603f7a1b1d1e8c001f8c4d69",
  "userName": "John Doe",
  "purchasedStoreName": "Fresh Mart - Downtown",
  "items": [
    {
      "productName": "Basmati Rice",
      "quantity": 2.5,
      "quantityType": "kg",
      "priceAtPurchase": 50,
      "totalItemPrice": 125
    }
  ],
  "totalAmount": 1500,
  "paymentStatus": "Pending",
  "orderStatus": "Processing",
  "purchaseDate": "2025-01-04T10:30:00Z"
}
```

---

#### 2. **Get Order History (with Pagination)**
```
GET /api/orders/history?page=1&limit=10&sortBy=purchaseDate
Authorization: Bearer <token>

Query Parameters:
- page: number (default: 1)
- limit: number (default: 10)
- sortBy: "purchaseDate" | "totalAmount"

Response (200):
{
  "orders": [
    {
      "_id": "603f7a1b1d1e8c001f8c4d71",
      "userName": "John Doe",
      "purchasedStoreName": "Fresh Mart",
      "itemCount": 5,
      "items": [
        {
          "productName": "Apple",
          "quantity": 2.5,
          "quantityType": "kg",
          "priceAtPurchase": 100,
          "totalItemPrice": 250
        }
      ],
      "totalAmount": 1500,
      "paymentStatus": "Paid",
      "orderStatus": "Delivered",
      "purchaseDate": "2025-01-04T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalOrders": 25,
    "limit": 10
  }
}
```

---

#### 3. **Get Order Details**
```
GET /api/orders/:orderId
Authorization: Bearer <token>

Response (200):
{
  "_id": "603f7a1b1d1e8c001f8c4d71",
  "user": {
    "_id": "603f7a1b1d1e8c001f8c4d69",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+91 9876543210",
    "address": { ... }
  },
  "userName": "John Doe",
  "purchasedStoreName": "Fresh Mart - Downtown",
  "items": [ ... ],
  "totalAmount": 1500,
  "paymentStatus": "Paid",
  "orderStatus": "Delivered",
  "purchaseDate": "2025-01-04T10:30:00Z",
  "paidAt": "2025-01-04T10:31:00Z",
  "paymentResult": { ... }
}
```

---

#### 4. **Predict Quantity (AI)**
```
GET /api/orders/:productId/predict-quantity
Authorization: Bearer <token>

Response (200):
{
  "prediction": {
    "hasPreviousPurchase": true,
    "predictedQuantity": 2.5,
    "averageQuantity": 2.3,
    "lastQuantity": 2.5,
    "minQuantity": 1.5,
    "maxQuantity": 3.0,
    "orderCount": 5,
    "confidence": 87,
    "standardDeviation": 0.65,
    "reasoning": "Based on your last 5 purchases, you consistently order 2.5 kg. 
                  Recommending 2.5 units (87% confidence)."
  },
  "history": [
    {
      "purchaseDate": "2025-01-04T10:30:00Z",
      "quantity": 2.5,
      "quantityType": "kg",
      "pricePerUnit": 50,
      "totalItemPrice": 125
    }
  ],
  "trend": {
    "trend": "stable",
    "direction": "→",
    "percentageChange": 2.5,
    "recentAverage": 2.4,
    "olderAverage": 2.34
  }
}
```

---

#### 5. **Smart Reorder with AI**
```
POST /api/orders/:orderId/reorder
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "useAIPrediction": true  // Enable AI quantity prediction
}

Response (200):
{
  "success": true,
  "orderId": "603f7a1b1d1e8c001f8c4d71",
  "purchaseDate": "2025-01-04T10:30:00Z",
  "purchasedStoreName": "Fresh Mart",
  "reorderItems": [
    {
      "_id": "603f7a1b1d1e8c001f8c4d6f",
      "name": "Basmati Rice",
      "pricePerUnit": 50,
      "unitType": "kg",
      "quantity": 2.5,
      "predictedQuantity": 2.5,
      "availableStock": 50,
      "inStock": true,
      "imageUrl": "/uploads/rice.jpg"
    }
  ],
  "suggestedTotal": 1500,
  "message": "Found 5 items to reorder with AI-predicted quantities"
}
```

---

#### 6. **Update Order Status (Admin)**
```
PUT /api/orders/:orderId
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "orderStatus": "Shipped",
  "paymentStatus": "Paid",
  "deliveryStatus": "Shipped"
}

Response (200):
{ ... updated order ... }
```

---

#### 7. **Update Payment Status**
```
PUT /api/orders/:orderId/payment
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "paypalOrderId": "3NR14294766481502",
  "status": "COMPLETED"
}

Response (200):
{
  "message": "Payment status updated successfully",
  "order": {
    "_id": "603f7a1b1d1e8c001f8c4d71",
    "paymentStatus": "Paid",
    "paidAt": "2025-01-04T10:31:00Z",
    "paymentResult": { ... }
  }
}
```

---

## AI Quantity Prediction

### Algorithm Overview
**File:** `backend/utils/quantityPrediction.js`

**Rule-Based Approach (Lightweight & Explainable):**

1. **Fetch History**: Get last N orders (default: 5) containing the product
2. **Extract Quantities**: Collect all quantities from historical orders
3. **Calculate Statistics**:
   - Average quantity
   - Standard deviation (consistency)
   - Min/Max quantities
4. **Apply Rules**:
   - Predicted = max(average, lastQuantity)
   - For "count": Round to nearest integer
   - For "kg": Round to 2 decimal places
5. **Calculate Confidence**:
   - Consistency score (lower std dev = higher confidence)
   - History size score (more orders = higher confidence)
   - Final confidence = (consistency + history_size) / 2

### Example Predictions

**Example 1: Weight-based (kg)**
```
Last 5 purchases of Rice:
- 2.0 kg
- 2.5 kg
- 2.2 kg
- 2.8 kg
- 2.5 kg (most recent)

Calculation:
- Average: 2.4 kg
- Last: 2.5 kg
- Predicted: max(2.4, 2.5) = 2.5 kg
- Confidence: 85%

Output: "Predict 2.5 kg of Rice (85% confidence)"
```

**Example 2: Count-based**
```
Last 5 purchases of Milk Bottles:
- 2 bottles
- 3 bottles
- 2 bottles
- 3 bottles
- 3 bottles (most recent)

Calculation:
- Average: 2.6 bottles
- Last: 3 bottles
- Predicted: round(max(2.6, 3)) = 3 bottles
- Confidence: 78%

Output: "Predict 3 bottles of Milk (78% confidence)"
```

### Functions

#### `predictReorderQuantity(userId, productId, quantityType)`
Returns predicted quantity with confidence and reasoning.

#### `getPurchaseHistory(userId, productId, limit)`
Returns array of user's past purchases for a specific product.

#### `calculateReorderTrend(userId, productId)`
Analyzes if customer is buying more/less over time.

---

## Frontend Components

### 1. OrderCard Component
**File:** `frontend/src/components/OrderCard.jsx`

Displays individual order summary with quick actions.

**Props:**
```javascript
{
  order: Object,          // Order data from backend
  onReorder: Function,    // Callback when reorder clicked
  onViewDetails: Function // Callback for viewing full details
}
```

**Features:**
- Order header with ID and date (relative & absolute)
- Order/payment status badges
- Store information
- Items list with quantities and prices
- Total amount
- Smart reorder button
- View details button

**Styling:** `frontend/src/components/OrderCard.css`

---

### 2. ReorderButton Component
**File:** `frontend/src/components/ReorderButton.jsx`

Smart reorder button with AI prediction modal.

**Props:**
```javascript
{
  orderId: String,              // Order ID to reorder
  onReorderSuccess: Function,   // Callback after success
  variant: "primary" | "secondary" // Button styling
}
```

**Features:**
- Fetches original order data
- Calls AI prediction for each item
- Adds items to cart with predicted quantities
- Shows prediction confidence & reasoning
- Toast notifications for feedback
- Loading state with spinner
- Prediction details modal

**Styling:** `frontend/src/components/ReorderButton.css`

---

### 3. MyOrders Page Component
**File:** `frontend/src/pages/MyOrders.jsx`

Complete order history page with pagination and sorting.

**Features:**
- Paginated order list
- Sort by date or amount
- Order card display
- Order details modal
- Smart reorder integration
- Loading, error, and empty states
- Responsive design

**Usage in App:**
```jsx
import MyOrders from './pages/MyOrders';

// Add to router
<Route path="/my-orders" element={<MyOrders />} />
```

**Styling:** `frontend/src/pages/MyOrders.css`

---

## Frontend API Utilities

**File:** `frontend/src/utils/api.js`

### Available Functions

```javascript
// Order History
fetchOrderHistory(page, limit, sortBy)
fetchOrderById(orderId)
createOrder(orderData)

// AI Prediction
getPredictedQuantity(productId)
getPurchaseHistory(productId, limit)

// Smart Reorder
smartReorder(orderId, useAIPrediction)

// Payment
updatePaymentStatus(orderId, paymentData)

// Legacy
getMyOrders()
```

---

## Usage Examples

### Example 1: Create an Order
```javascript
// Frontend
import { createOrder } from '../utils/api';

const handleCheckout = async () => {
  try {
    const orderData = {
      products: [
        {
          product: "603f7a1b1d1e8c001f8c4d6f",
          quantity: 2.5
        }
      ],
      totalAmount: 1500,
      purchasedStoreName: "Fresh Mart - Downtown"
    };
    
    const response = await createOrder(orderData);
    console.log('Order created:', response.data);
  } catch (error) {
    console.error('Order failed:', error);
  }
};
```

### Example 2: Smart Reorder with AI
```javascript
// Frontend - In ReorderButton component
const handleSmartReorder = async () => {
  try {
    const response = await smartReorder(orderId, true);
    const { reorderItems } = response.data;
    
    // Add each item to cart
    reorderItems.forEach(item => {
      dispatch({
        type: 'ADD_TO_CART',
        payload: {
          ...item,
          quantity: item.quantity // AI-predicted quantity
        }
      });
    });
  } catch (error) {
    toast.error('Reorder failed');
  }
};
```

### Example 3: Display Order History
```javascript
// Frontend
import MyOrders from './pages/MyOrders';

function App() {
  return (
    <Routes>
      <Route path="/my-orders" element={<MyOrders />} />
    </Routes>
  );
}
```

---

## Configuration & Setup

### Backend Setup

1. **Install Dependencies**
   ```bash
   npm install date-fns  // Already installed
   ```

2. **Update .env**
   ```
   MONGODB_URI=your_mongo_connection_string
   JWT_SECRET=your_secret_key
   PORT=3000
   ```

3. **Import Models in Server**
   ```javascript
   import Order from './models/Order.js';
   import ReorderLog from './models/ReorderLog.js';
   import Product from './models/Product.js';
   ```

4. **Register Routes**
   ```javascript
   import orderRoutes from './routes/orderRoutes.js';
   app.use('/api/orders', orderRoutes);
   ```

### Frontend Setup

1. **Install Dependencies**
   ```bash
   npm install react-toastify date-fns
   ```

2. **Update Router**
   ```jsx
   import MyOrders from './pages/MyOrders';
   
   <Route path="/my-orders" element={<MyOrders />} />
   ```

3. **Ensure CartContext has ADD_TO_CART action**
   ```javascript
   // In CartContext.jsx
   case 'ADD_TO_CART':
     // Handle adding items
   ```

4. **Import ToastContainer in App.jsx**
   ```jsx
   import { ToastContainer } from 'react-toastify';
   
   function App() {
     return (
       <>
         <ToastContainer />
         {/* Routes */}
       </>
     );
   }
   ```

---

## Data Migration (Optional)

If you have existing orders, migrate them:

```javascript
// Script to run once: backend/migrateOrders.js
import Order from './models/Order.js';

export const migrateOrdersToNewSchema = async () => {
  try {
    const orders = await Order.find({ items: { $exists: false } });
    
    for (const order of orders) {
      if (order.products && order.products.length > 0) {
        order.items = order.products.map(p => ({
          product: p.product,
          productName: p.name,
          productId: p.product,
          quantity: p.quantity,
          quantityType: 'count', // Default to count if not specified
          priceAtPurchase: p.price,
          totalItemPrice: p.price * p.quantity,
          imageUrl: p.imageUrl
        }));
        
        await order.save();
      }
    }
    console.log('Migration complete');
  } catch (error) {
    console.error('Migration error:', error);
  }
};
```

---

## Testing

### Manual Testing Checklist

- [ ] Create order with kg-based products
- [ ] Create order with count-based products
- [ ] Create order with mixed product types
- [ ] Fetch order history with pagination
- [ ] Test sorting by date and amount
- [ ] View order details
- [ ] Get AI prediction for a product
- [ ] Smart reorder with AI predictions
- [ ] Verify items added to cart with correct quantities
- [ ] Update payment status
- [ ] Update order status (admin)

---

## Troubleshooting

### Issue: Decimal quantity not saving
**Solution:** Ensure `mongoose.Types.Decimal128` is used for quantity field in schema

### Issue: Smart reorder not returning predictions
**Solution:** Check if user has at least 1 previous purchase of the product

### Issue: Cart not updating with reordered items
**Solution:** Verify CartContext has `ADD_TO_CART` action handler

### Issue: Pagination not working
**Solution:** Check if API returns proper pagination object with `totalPages` and `currentPage`

---

## Performance Optimization

1. **Indexes:** Database indexes are already created for efficient queries
2. **Lean Queries:** Using `.lean()` for read-only operations
3. **Pagination:** Prevents loading all orders at once
4. **Caching:** Consider caching user's average quantities

---

## Future Enhancements

1. **Weekly Reorder Automation:** Auto-create orders based on purchase patterns
2. **Seasonal Adjustments:** Adjust predictions based on season/time
3. **Family Profiles:** Support for family members with separate histories
4. **Wishlist Integration:** Save frequent items for quick reorder
5. **Price Comparison:** Show price differences from last purchase
6. **Subscription Orders:** Regular delivery of frequent items

---

## Support & Questions

For issues or clarifications, refer to:
- Backend Controller: `backend/controllers/orderController.js`
- Prediction Logic: `backend/utils/quantityPrediction.js`
- Frontend Components: `frontend/src/components/` and `frontend/src/pages/`
- API Routes: `backend/routes/orderRoutes.js`

---

**Last Updated:** January 4, 2025  
**Version:** 1.0.0

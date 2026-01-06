# 🗺️ Implementation Overview - Visual Guide

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERFACE                            │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  MyOrders Page (/my-orders)                              │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Page Header + Sort/Filter Controls                 │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │   │
│  │  │OrderCard │  │OrderCard │  │OrderCard │  │OrderCard │ │   │
│  │  │ Order #1 │  │ Order #2 │  │ Order #3 │  │ Order #4 │ │   │
│  │  │[Reorder] │  │[Reorder] │  │[Reorder] │  │[Reorder] │ │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Pagination: Page 1 of 3  [Previous] [Next]          │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  ReorderButton Modal (when clicked)                      │   │
│  │  🤖 AI Prediction Details                               │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Item: Basmati Rice                                  │ │   │
│  │  │ AI Predicted: 2.5 kg (87% confidence)               │ │   │
│  │  │                                                     │ │   │
│  │  │ [Continue Shopping] [Go to Cart →]                 │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  OrderDetailsModal (when View Details clicked)           │   │
│  │  Full order information with all items and details       │   │
│  │  [Close] [Smart Reorder]                               │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    React Hooks & Context
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                        API LAYER                                 │
│  fetchOrderHistory()    (pagination & sorting)                  │
│  fetchOrderById()       (order details)                         │
│  getPredictedQuantity() (AI predictions)                        │
│  smartReorder()         (reorder with AI)                       │
│  updatePaymentStatus()  (payment updates)                       │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND API ROUTES                            │
│  GET    /api/orders/history              getOrderHistory()      │
│  GET    /api/orders/:orderId             getOrderById()         │
│  GET    /api/orders/:productId/predict   predictQuantity()      │
│  POST   /api/orders/:orderId/reorder     smartReorder()         │
│  PUT    /api/orders/:orderId/payment     updatePaymentStatus()  │
│  POST   /api/orders                      createOrder()          │
│  PUT    /api/orders/:orderId             updateOrderStatus()    │
│  DELETE /api/orders/:orderId             deleteOrder()          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND CONTROLLERS                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ orderController.js                                       │   │
│  │ - createOrder()        → Create new order               │   │
│  │ - getOrderHistory()    → List with pagination            │   │
│  │ - getOrderById()       → Get full details                │   │
│  │ - predictQuantity()    → Call AI engine                  │   │
│  │ - smartReorder()       → Fetch & predict                 │   │
│  │ - updatePaymentStatus()→ Update payment                  │   │
│  │ - updateOrderStatus()  → Update status (admin)           │   │
│  │ - deleteOrder()        → Remove order (admin)            │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ quantityPrediction.js (AI ENGINE)                        │   │
│  │ - predictReorderQuantity()   → Calculate prediction      │   │
│  │ - getPurchaseHistory()       → Fetch past purchases      │   │
│  │ - calculateReorderTrend()    → Trend analysis            │   │
│  │                                                           │   │
│  │ Algorithm:                                               │   │
│  │ 1. Fetch last 5 purchases                               │   │
│  │ 2. Calculate average, std dev, min, max                 │   │
│  │ 3. Predict = max(average, lastQuantity)                 │   │
│  │ 4. Round for type (kg: 2 decimals, count: integer)     │   │
│  │ 5. Calculate confidence score                           │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    MONGODB SCHEMAS                               │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Product Collection (UPDATED)                             │   │
│  │ {                                                        │   │
│  │   name: String,                                          │   │
│  │   unitType: "kg" | "count",      ✨ NEW                 │   │
│  │   pricePerUnit: Number,          ✨ NEW                 │   │
│  │   availableStock: Number,        ✨ NEW                 │   │
│  │   storeName: String,             ✨ NEW                 │   │
│  │   ...existing fields...                                 │   │
│  │ }                                                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Order Collection (REDESIGNED)                            │   │
│  │ {                                                        │   │
│  │   user: ObjectId,                                        │   │
│  │   userName: String,                                      │   │
│  │   purchasedStoreName: String,                            │   │
│  │   items: [{                      ✨ RESTRUCTURED         │   │
│  │     productName: String,                                 │   │
│  │     quantity: Decimal128,                                │   │
│  │     quantityType: "kg" | "count",                        │   │
│  │     priceAtPurchase: Number,                             │   │
│  │     totalItemPrice: Number                               │   │
│  │   }],                                                    │   │
│  │   totalAmount: Number,                                   │   │
│  │   paymentStatus: String,                                 │   │
│  │   orderStatus: String,                                   │   │
│  │   purchaseDate: Date,                                    │   │
│  │   ...existing fields...                                 │   │
│  │ }                                                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ ReorderLog Collection (NEW)                              │   │
│  │ {                                                        │   │
│  │   user: ObjectId,                                        │   │
│  │   product: ObjectId,                                     │   │
│  │   predictedQuantity: Decimal128,                         │   │
│  │   actualQuantity: Decimal128,                            │   │
│  │   predictionAccuracy: String,                            │   │
│  │   quantityType: String,                                  │   │
│  │   reorderDate: Date,                                     │   │
│  │   daysSinceLastPurchase: Number                          │   │
│  │ }                                                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│  Indexes: user + purchaseDate, user + productId               │   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Smart Reorder

```
USER CLICKS "SMART REORDER"
    ↓
[ReorderButton.jsx]
    ├─ setLoading(true)
    ├─ Show spinner
    └─ Call smartReorder(orderId, true)
                   ↓
[api.js - smartReorder()]
    └─ POST /api/orders/:orderId/reorder
                   ↓
[orderController.js - smartReorder()]
    ├─ Fetch original order from DB
    ├─ Verify user authorization
    └─ For each item:
        ├─ Fetch product details
        ├─ Call predictReorderQuantity()
        │       ↓
        │  [quantityPrediction.js]
        │  ├─ Fetch user's last 5 purchases
        │  ├─ Extract quantities: [2.0, 2.5, 2.2, 2.8, 2.5]
        │  ├─ Calculate:
        │  │   - Average: 2.4 kg
        │  │   - StdDev: 0.32
        │  │   - Prediction: max(2.4, 2.5) = 2.5 kg
        │  │   - Confidence: 87%
        │  └─ Return { predictedQuantity: 2.5, confidence: 87 }
        │       ↑
        ├─ Create ReorderLog entry
        ├─ Check stock availability
        └─ Add to reorderItems
    └─ Return response with reorderItems
                   ↓
[api.js response handling]
    └─ Return { reorderItems, suggestedTotal }
                   ↓
[ReorderButton.jsx - handleSmartReorder()]
    ├─ For each reorderItem:
    │   ├─ Dispatch ADD_TO_CART action
    │   ├─ Include predictedQuantity
    │   └─ Update CartContext
    ├─ Show PredictionModal
    ├─ Display toast notification
    └─ Call onReorderSuccess()
                   ↓
[CartContext - cartReducer]
    ├─ ADD_TO_CART case
    ├─ Add item with predicted quantity
    ├─ Update state
    └─ Save to localStorage
                   ↓
USER SEES:
    1. Toast: "✅ 5 items added to cart!"
    2. Modal showing predictions
    3. Items in cart with quantities
    4. Ready to proceed to checkout
```

---

## AI Prediction Algorithm Flowchart

```
INPUT: userId, productId, quantityType
    ↓
┌─────────────────────────────────────────┐
│ STEP 1: Fetch Purchase History          │
│                                         │
│ Query: Find last 5 orders with product  │
│ SELECT quantity FROM orders             │
│ WHERE userId = ? AND productId = ?      │
│ ORDER BY purchaseDate DESC LIMIT 5      │
│                                         │
│ Result: [2.0, 2.5, 2.2, 2.8, 2.5]      │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ STEP 2: Calculate Statistics            │
│                                         │
│ Average   = (2.0+2.5+2.2+2.8+2.5) / 5   │
│           = 12.0 / 5 = 2.4 kg          │
│                                         │
│ Min       = 2.0 kg                      │
│ Max       = 2.8 kg                      │
│ Last      = 2.5 kg (most recent)       │
│                                         │
│ StdDev    = √(Σ(x - avg)² / n)         │
│           = √((0.16+0.01+0.04+0.16+0.01)/5)│
│           = √0.076 = 0.276             │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ STEP 3: Apply Prediction Rules          │
│                                         │
│ IF quantityType == "kg":                │
│   predicted = max(2.4, 2.5) = 2.5      │
│   round to 2 decimals → 2.50 kg        │
│                                         │
│ IF quantityType == "count":             │
│   predicted = max(2.4, 2.5) = 2.5      │
│   round to integer → 3 items            │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ STEP 4: Calculate Confidence            │
│                                         │
│ Consistency Score:                      │
│   = 1 - (StdDev / Average)              │
│   = 1 - (0.276 / 2.4)                  │
│   = 1 - 0.115 = 0.885                  │
│                                         │
│ History Score:                          │
│   = min(orderCount / 5, 1)              │
│   = min(5 / 5, 1) = 1.0                │
│                                         │
│ Final Confidence:                       │
│   = (0.885 + 1.0) / 2 * 100            │
│   = 94.25% → round to 94%              │
└─────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────┐
│ STEP 5: Generate Reasoning              │
│                                         │
│ "Based on your last 5 purchases,       │
│  you consistently order 2.5 kg.         │
│  Recommending 2.5 units (94% confidence)│
│  with confidence based on:              │
│  - Consistent purchase pattern          │
│  - Good historical data (5 purchases)   │
│  - Recent trend stable"                │
└─────────────────────────────────────────┘
    ↓
OUTPUT: {
  hasPreviousPurchase: true,
  predictedQuantity: 2.5,
  averageQuantity: 2.4,
  lastQuantity: 2.5,
  minQuantity: 2.0,
  maxQuantity: 2.8,
  orderCount: 5,
  confidence: 94,
  standardDeviation: 0.28,
  reasoning: "Based on your last 5 purchases..."
}
```

---

## Component Hierarchy

```
App.jsx
├── Navbar
├── CartContext Provider
├── AuthContext Provider
├── Routes
│   ├── /
│   ├── /products
│   ├── /cart
│   ├── /checkout
│   ├── /my-orders              ← MyOrders Page
│   │   ├── Page Header
│   │   ├── Sort Controls       ← Dropdown
│   │   ├── Orders List
│   │   │   ├── OrderCard       ← Component
│   │   │   │   ├── Order Header
│   │   │   │   ├── Store Info
│   │   │   │   ├── Items List
│   │   │   │   ├── Total Amount
│   │   │   │   ├── ReorderButton ← Component
│   │   │   │   │   ├── onClick Handler
│   │   │   │   │   ├── Loading Spinner
│   │   │   │   │   └── PredictionModal
│   │   │   │   │       ├── Modal Header
│   │   │   │   │       ├── Predictions List
│   │   │   │   │       ├── Summary
│   │   │   │   │       └── Action Buttons
│   │   │   │   └── View Details Button
│   │   │   └── OrderCard (repeat)
│   │   ├── Pagination
│   │   └── OrderDetailsModal
│   │       ├── Customer Info
│   │       ├── Order Status
│   │       ├── Items Table
│   │       └── ReorderButton
│   └── Other Routes
├── Footer
└── ToastContainer
```

---

## State Management Flow

```
CartContext (Global State)
├── cartItems: []
│   └── Each item:
│       ├── _id
│       ├── name
│       ├── quantity
│       ├── pricePerUnit
│       ├── unitType
│       ├── predictedQuantity (from reorder)
│       └── ...other fields
│
├── dispatch action:
│   ├── ADD_TO_CART
│   │   └── Adds item with quantity
│   ├── REMOVE_FROM_CART
│   ├── INCREMENT
│   ├── DECREMENT
│   ├── UPDATE_QUANTITY
│   └── CLEAR_CART
│
└── Used by:
    ├── MyOrders.jsx (when reordering)
    ├── CartPage.jsx
    └── Checkout.jsx
```

---

## Database Query Patterns

```
1. CREATE ORDER
   INSERT INTO orders (
     user, userName, purchasedStoreName,
     items, totalAmount, paymentStatus,
     orderStatus, purchaseDate
   ) VALUES (...)

2. GET ORDER HISTORY (Paginated)
   SELECT * FROM orders
   WHERE user = ?
   ORDER BY purchaseDate DESC
   LIMIT 10 OFFSET 0

3. GET PURCHASE HISTORY (For AI)
   SELECT quantity, quantityType, priceAtPurchase
   FROM orders
   WHERE user = ? AND items.productId = ?
   ORDER BY purchaseDate DESC
   LIMIT 5

4. CALCULATE AVERAGE QUANTITY
   SELECT AVG(items.quantity) as avg_qty
   FROM orders
   WHERE user = ? AND items.productId = ?

5. CREATE REORDER LOG
   INSERT INTO reorderlogs (
     user, product, predictedQuantity,
     actualQuantity, predictionAccuracy,
     reorderDate, daysSinceLastPurchase
   ) VALUES (...)

Indexes:
├── orders: (user, purchaseDate)
├── orders: (user, items.productId)
└── reorderlogs: (user, product, reorderDate)
```

---

## Error Handling Flow

```
User Action
    ↓
Try Block
├─ Fetch Data / Process Request
├─ Validate Input
├─ Execute Business Logic
└─ Return Success Response
    ↓
Catch Block (if error occurs)
├─ Log error to console
├─ Determine error type
│   ├─ Network Error → Show "Network issue"
│   ├─ Validation Error → Show specific error
│   ├─ Authorization Error → Show "Not authorized"
│   ├─ Not Found → Show "Item not found"
│   └─ Server Error → Show "Something went wrong"
├─ Create appropriate response
│   ├─ Backend: HTTP error code
│   ├─ Frontend: Toast notification
│   └─ User: Clear error message
└─ Optional: Provide recovery action
   └─ Retry button / Go back link
```

---

## Performance Optimization

```
Backend Optimization:
├── Database Indexes
│   └── user + purchaseDate
│   └── user + productId
├── Lean Queries
│   └── .lean() for read-only operations
├── Pagination
│   └── 10 items per page
└── Async Operations
    └── Promise.all() for parallel queries

Frontend Optimization:
├── Component Memoization
│   └── React.memo() where needed
├── Lazy Loading
│   └── Modal content loads on demand
├── CSS Optimization
│   └── Minimal repaints and reflows
├── Bundle Optimization
│   └── Code splitting ready
└── Caching
    └── localStorage for cart
```

---

## Deployment Architecture

```
Production Environment:

Frontend (React App)
├── Hosted on: Vercel / Netlify / AWS S3
├── CDN: CloudFlare / AWS CloudFront
└── Build: npm run build → dist/

Backend (Node.js + Express)
├── Hosted on: Heroku / AWS EC2 / DigitalOcean
├── Load Balancer: Nginx / HAProxy
├── Process Manager: PM2
└── Logs: Winston / Morgan

Database (MongoDB)
├── Hosted on: MongoDB Atlas (Cloud)
├── Backup: Automated daily backups
├── Replication: 3-node replica set
└── Monitoring: Cloud monitoring enabled

Communication:
├── HTTPS/TLS encryption
├── CORS configured
├── Rate limiting enabled
└── JWT token validation

Monitoring:
├── Error tracking: Sentry
├── Performance: New Relic / DataDog
├── Logs: ELK Stack / CloudWatch
└── Alerts: PagerDuty / Slack
```

---

**End of Visual Guide**

*All diagrams and flows are based on the actual implementation.*

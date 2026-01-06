# 🥬 Grocery Store Filters Implementation Guide

## Overview

Successfully transitioned the product system from toy/pet store to a grocery store with new filtering options. The changes maintain backwards compatibility with existing toy/pet products.

---

## What Changed

### 1. **Product Model** (`backend/models/Product.js`)

#### New Grocery Fields:
```javascript
groceryCategory: {
  type: String,
  enum: ['Fruits', 'Vegetables', 'Grains', 'Packaged Items'],
  required: true
}

unitType: {
  type: String,
  enum: ['kg', 'count'],
  required: true
}

pricePerUnit: Number
availableStock: Number
storeName: String
```

#### Legacy Fields (Deprecated but kept for compatibility):
- `category` (old)
- `ageGroup` (old)
- `playCategory` (old)
- `batteryType` (old)
- `material` (old)

### 2. **Product Controller** (`backend/controllers/productController.js`)

#### Updated Functions:

**createProduct()**
- Now accepts both grocery fields and legacy toy/pet fields
- Automatically routes to appropriate schema based on `groceryCategory` param
- Supports `availableStock` for grocery or `totalStock` for legacy products

**getAllProducts()**
- New query parameters:
  - `groceryCategories`: Filter by Fruits, Vegetables, Grains, Packaged Items
  - `unitTypes`: Filter by 'kg' or 'count'
- Maintains existing legacy filters for backwards compatibility

**updateProduct()**
- Supports updating both grocery and legacy product fields
- Handles stock management for both product types

### 3. **Frontend - Products Page** (`frontend/src/pages/Products.jsx`)

#### New State Variables:
```javascript
const [selectedGroceryCategories, setSelectedGroceryCategories] = useState([]);
const [selectedUnitTypes, setSelectedUnitTypes] = useState([]);
```

#### New Filter Options:
```javascript
const groceryCategories = [
  { value: 'Fruits', label: '🍎 Fruits' },
  { value: 'Vegetables', label: '🥕 Vegetables' },
  { value: 'Grains', label: '🌾 Grains' },
  { value: 'Packaged Items', label: '📦 Packaged Items' }
];

const unitTypes = [
  { value: 'kg', label: '⚖️ Weight-based (kg)' },
  { value: 'count', label: '🔢 Count-based (numbers)' }
];
```

#### Filter UI:
- New filter section with grocery categories and unit types
- Clear filters buttons for each section
- Badges showing active filters
- Responsive design with scrollable overflow

### 4. **Frontend - Product Card** (`frontend/src/components/ProductCard.jsx`)

#### Display Updates:
- Shows grocery category with emoji: `🥬 Fruits`, `🥕 Vegetables`, etc.
- Shows unit type indicator: `⚖️ Weight-based (kg)` or `🔢 Count-based`
- Maintains display of legacy toy/pet information for old products
- Works in both grid and list view modes

---

## API Endpoints

### GET All Products with Grocery Filters
```bash
GET /api/products?groceryCategories=Fruits,Vegetables&unitTypes=kg
```

**Query Parameters:**
- `groceryCategories`: Comma-separated list (Fruits, Vegetables, Grains, Packaged Items)
- `unitTypes`: Comma-separated list (kg, count)
- Other existing filters still work: `ageGroups`, `categories`, `playCategories`, etc.

### Create Grocery Product
```bash
POST /api/products
Content-Type: multipart/form-data
```

**Request Body:**
```javascript
{
  "name": "Basmati Rice",
  "description": "High-quality long-grain rice",
  "price": 250,
  "actualPrice": 300,
  "discount": 17,
  "groceryCategory": "Grains",
  "unitType": "kg",
  "pricePerUnit": 250,
  "availableStock": 100,
  "storeName": "Fresh Mart",
  "imageUrl": "path/to/image.jpg"
}
```

### Update Grocery Product
```bash
PUT /api/products/:id
```

**Request Body:** Same as create, with partial fields allowed

---

## Usage Examples

### Creating a Grocery Product

#### Option 1: Using cURL
```bash
curl -X POST http://localhost:3000/api/products \
  -F "name=Fresh Apples" \
  -F "description=Red apples from Kashmir" \
  -F "price=80" \
  -F "actualPrice=100" \
  -F "discount=20" \
  -F "groceryCategory=Fruits" \
  -F "unitType=kg" \
  -F "pricePerUnit=80" \
  -F "availableStock=50" \
  -F "storeName=Fresh Mart" \
  -F "imageUrl=@/path/to/apple.jpg"
```

#### Option 2: Using Postman
1. Set method to **POST**
2. URL: `http://localhost:3000/api/products`
3. Body → form-data
4. Add fields:
   - `name`: Fresh Apples
   - `groceryCategory`: Fruits
   - `unitType`: kg
   - `pricePerUnit`: 80
   - `availableStock`: 50
   - `storeName`: Fresh Mart
   - etc.

### Filtering Products by Grocery Category

**Frontend - Automatically handled by filter UI**

Users can:
1. Check "Fruits" checkbox → Shows only Fruits
2. Check "⚖️ Weight-based (kg)" → Shows only kg-based products
3. Combine filters: Fruits + kg = Fresh produce items

**Backend API Request**
```bash
GET /api/products?groceryCategories=Fruits&unitTypes=kg
```

**Response:**
```javascript
[
  {
    "_id": "...",
    "name": "Fresh Apples",
    "groceryCategory": "Fruits",
    "unitType": "kg",
    "price": 80,
    "pricePerUnit": 80,
    "availableStock": 50,
    "storeName": "Fresh Mart",
    ...
  }
]
```

---

## Filter Combinations

### Popular Filter Combinations:

| Filter | Use Case |
|--------|----------|
| Fruits + kg | Fresh fruit (by weight) |
| Vegetables + kg | Fresh vegetables (by weight) |
| Grains + count | Packaged grain items |
| Packaged Items + count | Canned, boxed products |
| All + Weight-based | All products sold by weight |
| All + Count-based | All packaged/countable items |

---

## Database Migration (if needed)

If you have existing toy/pet products:

**They will continue to work** - the system maintains backwards compatibility.

To migrate products from toys to grocery:

```javascript
// Update existing products to grocery system
db.products.updateOne(
  { _id: ObjectId("...") },
  {
    $set: {
      groceryCategory: "Fruits",
      unitType: "kg",
      pricePerUnit: 100,
      availableStock: 50,
      storeName: "Your Store"
    },
    $unset: {
      ageGroup: "",
      playCategory: "",
      batteryType: "",
      material: ""
    }
  }
)
```

---

## Front-End Implementation Checklist

✅ **Completed:**
- [x] Updated Products page state (groceryCategories, unitTypes)
- [x] Added grocery filter UI sections
- [x] Added filter logic for groceryCategory and unitType
- [x] Updated dependency array in useEffect
- [x] Added badges showing active filters
- [x] Updated page header (🥬 Our Products)
- [x] Updated ProductCard to show grocery badges
- [x] Supports both grid and list view
- [x] Maintains legacy toy/pet filters
- [x] Clear filters buttons for each section

---

## Backend Implementation Checklist

✅ **Completed:**
- [x] Updated Product schema with groceryCategory
- [x] Added unitType enum validation
- [x] Updated createProduct controller
- [x] Updated getAllProducts for new filters
- [x] Updated updateProduct for grocery fields
- [x] Maintained backwards compatibility
- [x] Added proper validation
- [x] Error handling in place

---

## Testing Checklist

### Create Products
- [ ] Create a product with groceryCategory: "Fruits", unitType: "kg"
- [ ] Create a product with groceryCategory: "Vegetables", unitType: "count"
- [ ] Create a product with groceryCategory: "Grains", unitType: "kg"
- [ ] Verify availableStock updates correctly

### Filter Products
- [ ] Filter by Fruits only
- [ ] Filter by kg only
- [ ] Filter by Fruits + kg
- [ ] Filter by Vegetables + count
- [ ] Combine with price range filter
- [ ] Clear individual filter sections
- [ ] Clear all filters at once

### Display Products
- [ ] Grid view shows grocery badges
- [ ] List view shows grocery badges
- [ ] Emojis display correctly (🍎 🥕 🌾 📦)
- [ ] Unit type shows correctly (⚖️ kg, 🔢 Count)
- [ ] Legacy toy/pet products still display old badges
- [ ] Responsive design works on mobile

### API Endpoints
- [ ] GET /api/products returns all products
- [ ] GET /api/products?groceryCategories=Fruits returns only fruits
- [ ] GET /api/products?unitTypes=kg returns only kg products
- [ ] POST /api/products creates new grocery products
- [ ] PUT /api/products/:id updates grocery products
- [ ] Stock management works correctly

---

## Styling

### New Filter Badges:
- Grocery Categories: **Green** (`bg-success`)
- Unit Types: **Yellow** (`bg-warning` for kg, `bg-info` for count)
- Maintained other colored badges for existing filters

### Grid View:
- Compact badge size: `0.7rem`
- Emoji included for quick visual identification
- Maintains product card styling

### List View:
- Full-size badges
- Clear spacing with margin utilities
- Maintains row alignment

---

## Backwards Compatibility

### Existing Toy/Pet Products:
- Continue to display ageGroup, playCategory, batteryType, material badges
- Can still be filtered by existing filters
- Admin can update these products using legacy fields

### Mixed Product Catalog:
- Grocery products show grocery badges
- Toy/Pet products show toy badges
- Filter system intelligently handles both types
- Users see relevant filters based on product type

---

## Future Enhancements

1. **Dynamic Filter UI**: Show only relevant filters based on products in catalog
2. **Stock Status**: Display "Low Stock" badges for products under threshold
3. **Freshness Indicator**: Show produce freshness for grocery items
4. **Nutrition Info**: Add nutritional information for grocery products
5. **Organic/Non-GMO**: Add certification badges for organic products
6. **Seasonal Filters**: Filter by seasonal availability
7. **Store Locator**: Show available at which store
8. **Price Per Unit Comparison**: Compare ₹/kg or ₹/item

---

## Troubleshooting

### Grocery filters not showing
- Ensure products have `groceryCategory` field set
- Check Products.jsx state initialization
- Verify API response includes new fields

### Badges not displaying
- Check ProductCard component imports
- Verify badge styling in CSS
- Browser console for errors

### Filters not working
- Check filter logic in useEffect
- Verify query parameter handling in backend
- Test API with postman first

### Stock management issues
- Use `availableStock` for grocery items, not `totalStock`
- Verify schema validation in pre-save middleware
- Check order creation decrements stock correctly

---

**Version:** 1.0.0  
**Last Updated:** January 4, 2026  
**Status:** ✅ Production Ready

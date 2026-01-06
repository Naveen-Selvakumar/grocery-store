import Product from "../models/Product.js";

// Create Product
export const createProduct = async (req, res) => {
  try {
    const { 
      name, 
      description, 
      price, 
      actualPrice, 
      discount, 
      groceryCategory,
      unitType,
      pricePerUnit,
      availableStock,
      storeName,
      // Legacy toy/pet fields
      category, 
      ageGroup, 
      playCategory,
      batteryType,
      material,
      totalStock, 
      inStock 
    } = req.body;
    const imageUrl = req.file ? req.file.path : null;

    // For grocery products, use availableStock; for legacy products, use totalStock
    const stockCount = availableStock !== undefined ? parseInt(availableStock) : parseInt(totalStock) || 0;

    // Parse material array if it's a string
    let materialArray = material;
    if (typeof material === 'string') {
      materialArray = material.split(',').map(m => m.trim());
    }

    const productData = {
      name,
      description,
      price,
      actualPrice,
      discount: discount || 0,
      imageUrl,
      popularity: 0 // Initialize popularity
    };

    // Add grocery fields if provided
    if (groceryCategory) {
      productData.groceryCategory = groceryCategory;
      productData.unitType = unitType || 'count';
      productData.pricePerUnit = pricePerUnit || price;
      productData.availableStock = stockCount;
      productData.storeName = storeName || 'Default Store';
    } else {
      // Legacy toy/pet store fields
      productData.category = category;
      productData.ageGroup = ageGroup || '3-5 years';
      productData.playCategory = playCategory || 'indoor';
      productData.batteryType = batteryType || 'no-battery';
      productData.material = materialArray || ['plastic'];
      productData.totalStock = stockCount;
    }

    // Auto-manage inStock status based on stock
    if (stockCount > 0) {
      productData.inStock = true;
    } else {
      productData.inStock = false;
      productData.availableStock = 0;
      productData.totalStock = 0;
    }

    console.log('Creating product with data:', productData);

    const product = await Product.create(productData);
    res.status(201).json(product);
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ message: err.message });
  }
};
   
// Get All Products with filtering and sorting
export const getAllProducts = async (req, res) => {
  try {
    const { 
      // Grocery filters
      groceryCategories,
      unitTypes,
      // Legacy toy/pet filters
      ageGroups, 
      categories, 
      playCategories,
      batteryTypes,
      materials,
      // Sorting and price filters
      sortBy = 'name', 
      sortOrder = 'asc',
      minPrice,
      maxPrice,
      inStock
    } = req.query;

    // Build filter object
    let filter = {};

    // Grocery category filter (multi-select)
    if (groceryCategories) {
      const groceryCategoryArray = Array.isArray(groceryCategories) ? groceryCategories : groceryCategories.split(',');
      filter.groceryCategory = { $in: groceryCategoryArray };
    }

    // Unit type filter (kg vs count)
    if (unitTypes) {
      const unitTypeArray = Array.isArray(unitTypes) ? unitTypes : unitTypes.split(',');
      filter.unitType = { $in: unitTypeArray };
    }

    // Age group filter (multi-select) - legacy
    if (ageGroups) {
      const ageGroupArray = Array.isArray(ageGroups) ? ageGroups : ageGroups.split(',');
      filter.ageGroup = { $in: ageGroupArray };
    }

    // Category filter (multi-select) - legacy
    if (categories) {
      const categoryArray = Array.isArray(categories) ? categories : categories.split(',');
      filter.category = { $in: categoryArray };
    }

    // Play category filter (indoor/outdoor) - legacy
    if (playCategories) {
      const playCategoryArray = Array.isArray(playCategories) ? playCategories : playCategories.split(',');
      filter.playCategory = { $in: playCategoryArray };
    }

    // Battery type filter
    if (batteryTypes) {
      const batteryTypeArray = Array.isArray(batteryTypes) ? batteryTypes : batteryTypes.split(',');
      filter.batteryType = { $in: batteryTypeArray };
    }

    // Material filter (can have multiple materials per product)
    if (materials) {
      const materialArray = Array.isArray(materials) ? materials : materials.split(',');
      filter.material = { $in: materialArray };
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    // Stock filter
    if (inStock !== undefined) {
      filter.inStock = inStock === 'true';
    }

    // Build sort object
    let sort = {};
    switch (sortBy) {
      case 'price':
        sort.price = sortOrder === 'desc' ? -1 : 1;
        break;
      case 'popularity':
        sort.popularity = -1; // Always descending for popularity
        break;
      case 'newest':
        sort.createdAt = -1; // Always descending for newest
        break;
      case 'rating':
        sort.averageRating = -1; // Always descending for rating
        break;
      default:
        sort.name = sortOrder === 'desc' ? -1 : 1;
    }

    const products = await Product.find(filter).sort(sort);
    res.json(products);
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get Single Product
export const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
};

// Update Product
export const updateProduct = async (req, res) => {
  try {
    const { 
      name, 
      description, 
      price, 
      actualPrice, 
      discount,
      // Grocery fields
      groceryCategory,
      unitType,
      pricePerUnit,
      availableStock,
      storeName,
      // Legacy toy/pet fields
      category, 
      ageGroup, 
      playCategory,
      batteryType,
      material,
      totalStock, 
      inStock 
    } = req.body;
    const imageUrl = req.file ? req.file.path : undefined;

    // Determine stock value
    const stockCount = availableStock !== undefined ? parseInt(availableStock) : parseInt(totalStock);

    // Parse material array if it's a string
    let materialArray = material;
    if (typeof material === 'string') {
      materialArray = material.split(',').map(m => m.trim());
    }

    // Build update object
    const updateData = {
      name,
      description,
      price,
      actualPrice,
      discount: discount || 0,
      ...(imageUrl && { imageUrl })
    };

    // Add grocery fields if provided
    if (groceryCategory) {
      updateData.groceryCategory = groceryCategory;
      updateData.unitType = unitType || 'count';
      updateData.pricePerUnit = pricePerUnit || price;
      updateData.availableStock = stockCount;
      updateData.storeName = storeName || 'Default Store';
    } else {
      // Legacy toy/pet store fields
      updateData.category = category;
      updateData.ageGroup = ageGroup;
      updateData.playCategory = playCategory;
      updateData.batteryType = batteryType;
      updateData.material = materialArray;
      updateData.totalStock = stockCount;
    }

    // Auto-manage inStock status based on stock
    if (stockCount > 0) {
      updateData.inStock = true;
    } else {
      updateData.inStock = false;
      if (groceryCategory) {
        updateData.availableStock = 0;
      } else {
        updateData.totalStock = 0;
      }
    }

    console.log('Updating product with data:', updateData);

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Delete Product
export const deleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted" });
};

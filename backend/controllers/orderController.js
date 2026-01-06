import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ReorderLog from "../models/ReorderLog.js";
import User from "../models/User.js";
import {
  predictReorderQuantity,
  getPurchaseHistory,
  calculateReorderTrend
} from "../utils/quantityPrediction.js";

/**
 * CREATE ORDER
 * Handles order creation with support for both kg-based and count-based quantities
 */
export const createOrder = async (req, res) => {
  try {
    console.log('=== Order Creation Request ===');
    console.log('Request body:', req.body);
    console.log('User:', req.user);
    
    const { products, totalAmount, purchasedStoreName } = req.body;

    // Validate products array
    if (!products || !Array.isArray(products) || products.length === 0) {
      console.error('Invalid products array:', products);
      return res.status(400).json({ message: 'Products array is required and must not be empty' });
    }

    // Validate total amount
    if (!totalAmount || totalAmount <= 0) {
      console.error('Invalid total amount:', totalAmount);
      return res.status(400).json({ message: 'Valid total amount is required' });
    }

    // Get user details
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Build order items with proper quantity type support
    const orderItems = [];
    let calculatedTotal = 0;

    for (const item of products) {
      console.log('Processing product item:', item);
      
      if (!item.product && !item.productId) {
        console.error('Product ID missing in item:', item);
        return res.status(400).json({ message: 'Product ID is required for each item' });
      }

      const prodId = item.product || item.productId;
      const prod = await Product.findById(prodId);
      if (!prod) {
        console.error(`Product not found: ${prodId}`);
        return res.status(400).json({ message: `Product ${prodId} not found` });
      }

      const requestedQuantity = parseFloat(item.quantity) || 1;

      // VALIDATION: Quantity type must match product type
      if (prod.unitType === 'count' && !Number.isInteger(requestedQuantity)) {
        return res.status(400).json({
          message: `Product "${prod.name}" only accepts integer quantities. Got ${requestedQuantity}`
        });
      }

      // Check if enough stock is available
      if (prod.availableStock < requestedQuantity) {
        console.error(`Insufficient stock for product ${prod.name}. Available: ${prod.availableStock}, Requested: ${requestedQuantity}`);
        return res.status(400).json({ 
          message: `Insufficient stock for ${prod.name}. Only ${prod.availableStock} ${prod.unitType} available.` 
        });
      }

      // Check if product is in stock
      if (!prod.inStock || prod.availableStock === 0) {
        console.error(`Product ${prod.name} is out of stock`);
        return res.status(400).json({ 
          message: `${prod.name} is currently out of stock.` 
        });
      }

      console.log('Found product:', prod);

      // Calculate item total
      const itemTotal = requestedQuantity * prod.pricePerUnit;
      calculatedTotal += itemTotal;

      orderItems.push({
        product: prod._id,
        productName: prod.name,
        productId: prod._id,
        quantity: requestedQuantity,
        quantityType: prod.unitType,
        priceAtPurchase: prod.pricePerUnit,
        totalItemPrice: itemTotal,
        imageUrl: prod.imageUrl
      });
    }

    console.log('Creating order with items:', orderItems);

    // Create order with new schema
    const order = await Order.create({
      user: req.user._id,
      userName: user.name,
      purchasedStoreName: purchasedStoreName || 'Default Store',
      items: orderItems,
      products: orderItems.map(item => ({
        product: item.product,
        name: item.productName,
        price: item.priceAtPurchase,
        imageUrl: item.imageUrl,
        quantity: item.quantity
      })),
      totalAmount: calculatedTotal || totalAmount,
      purchaseDate: new Date()
    });

    // Update stock for each product after successful order creation
    for (const item of orderItems) {
      const product = await Product.findById(item.product);
      if (product) {
        product.availableStock -= item.quantity;
        
        // Update inStock status based on remaining stock
        if (product.availableStock <= 0) {
          product.inStock = false;
          product.availableStock = 0;
        }
        
        await product.save();
        console.log(`Updated stock for ${product.name}: ${product.availableStock} ${product.unitType} remaining`);
      }
    }

    console.log('Order created successfully:', order);
    res.status(201).json(order);
  } catch (err) {
    console.error('=== Order Creation Error ===');
    console.error('Error message:', err.message);
    console.error('Error stack:', err.stack);
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET ORDER HISTORY
 * Fetches all orders for the current user with pagination and sorting
 */
export const getOrderHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = 'purchaseDate' } = req.query;
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj = {};
    if (sortBy === 'purchaseDate') {
      sortObj.purchaseDate = -1; // Newest first
    } else if (sortBy === 'totalAmount') {
      sortObj.totalAmount = -1;
    }

    // Fetch orders with pagination
    const orders = await Order.find({ user: req.user._id })
      .select('_id userName purchasedStoreName items totalAmount paymentStatus orderStatus purchaseDate')
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const totalOrders = await Order.countDocuments({ user: req.user._id });

    // Format response
    const formattedOrders = orders.map(order => ({
      _id: order._id,
      userName: order.userName,
      purchasedStoreName: order.purchasedStoreName,
      itemCount: order.items.length,
      items: order.items.map(item => ({
        productName: item.productName,
        quantity: typeof item.quantity === 'object'
          ? parseFloat(item.quantity.toString())
          : item.quantity,
        quantityType: item.quantityType,
        priceAtPurchase: item.priceAtPurchase,
        totalItemPrice: item.totalItemPrice
      })),
      totalAmount: order.totalAmount,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      purchaseDate: order.purchaseDate
    }));

    res.json({
      orders: formattedOrders,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit: parseInt(limit)
      }
    });
  } catch (err) {
    console.error('Error fetching order history:', err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET ORDER BY ID
 * Fetches a specific order with all details
 */
export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate('user', 'name email phone address')
      .lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Verify order belongs to current user
    if (order.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    // Format response
    const formattedOrder = {
      ...order,
      items: order.items.map(item => ({
        ...item,
        quantity: typeof item.quantity === 'object'
          ? parseFloat(item.quantity.toString())
          : item.quantity
      }))
    };

    res.json(formattedOrder);
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * PREDICT REORDER QUANTITY
 * Uses AI to predict quantity for a product based on purchase history
 * Returns prediction with confidence score and reasoning
 */
export const predictQuantity = async (req, res) => {
  try {
    const { productId } = req.params;

    // Verify product exists
    const product = await Product.findById(productId).select('unitType');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Get prediction
    const prediction = await predictReorderQuantity(
      req.user._id,
      productId,
      product.unitType
    );

    // Get purchase history for context
    const history = await getPurchaseHistory(req.user._id, productId, 5);

    // Get trend analysis
    const trend = await calculateReorderTrend(req.user._id, productId);

    res.json({
      prediction,
      history,
      trend
    });
  } catch (err) {
    console.error('Error predicting quantity:', err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * SMART REORDER
 * Handles reorder logic with AI-predicted quantities
 * Creates a structured response for the frontend to add items to cart
 */
export const smartReorder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { useAIPrediction = true } = req.body;

    // Fetch original order
    const originalOrder = await Order.findById(orderId);
    if (!originalOrder) {
      return res.status(404).json({ message: 'Original order not found' });
    }

    // Verify order belongs to current user
    if (originalOrder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to reorder this order' });
    }

    // Build reorder items with AI predictions
    const reorderItems = [];

    for (const item of originalOrder.items) {
      const product = await Product.findById(item.productId);
      if (!product) continue; // Skip if product no longer exists

      let reorderQuantity = item.quantity;

      // Use AI prediction if enabled
      if (useAIPrediction) {
        const prediction = await predictReorderQuantity(
          req.user._id,
          item.productId,
          product.unitType
        );

        if (prediction.hasPreviousPurchase) {
          reorderQuantity = prediction.predictedQuantity;

          // Log the reorder prediction
          await ReorderLog.create({
            user: req.user._id,
            product: item.productId,
            productName: item.productName,
            originalOrder: originalOrder._id,
            predictedQuantity: prediction.predictedQuantity,
            actualQuantity: reorderQuantity,
            quantityType: product.unitType,
            daysSinceLastPurchase: Math.floor(
              (Date.now() - originalOrder.purchaseDate) / (1000 * 60 * 60 * 24)
            ),
            predictionAccuracy: 'pending' // Will be updated after user confirms
          });
        }
      }

      // Check stock
      if (product.availableStock >= reorderQuantity) {
        reorderItems.push({
          _id: product._id,
          name: product.name,
          pricePerUnit: product.pricePerUnit,
          price: product.pricePerUnit, // For backwards compatibility
          unitType: product.unitType,
          quantity: product.unitType === 'count' ? Math.round(reorderQuantity) : reorderQuantity,
          availableStock: product.availableStock,
          imageUrl: product.imageUrl,
          inStock: product.inStock,
          totalStock: product.availableStock, // For backwards compatibility
          predictedQuantity: reorderQuantity
        });
      }
    }

    // Calculate total for display
    const suggestedTotal = reorderItems.reduce(
      (sum, item) => sum + (item.quantity * item.pricePerUnit),
      0
    );

    res.json({
      success: true,
      orderId: originalOrder._id,
      purchaseDate: originalOrder.purchaseDate,
      purchasedStoreName: originalOrder.purchasedStoreName,
      reorderItems,
      suggestedTotal: Math.round(suggestedTotal * 100) / 100,
      message: `Found ${reorderItems.length} items to reorder with AI-predicted quantities`
    });
  } catch (err) {
    console.error('Error processing smart reorder:', err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET MY ORDERS (Backward compatibility)
 * Legacy endpoint - use getOrderHistory instead
 */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("products.product", "name price imageUrl");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET ALL ORDERS (Admin)
 */
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .populate("products.product", "name price");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * UPDATE ORDER STATUS (Admin)
 */
export const updateOrderStatus = async (req, res) => {
  try {
    const { deliveryStatus, paymentStatus, orderStatus } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (deliveryStatus) order.deliveryStatus = deliveryStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (orderStatus) order.orderStatus = orderStatus;

    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * UPDATE PAYMENT STATUS
 */
export const updatePaymentStatus = async (req, res) => {
  try {
    console.log('=== Payment Status Update Request ===');
    console.log('Order ID:', req.params.id);
    console.log('Request body:', req.body);
    console.log('User:', req.user);
    
    const { paypalOrderId, status } = req.body;
    const orderId = req.params.id;

    const order = await Order.findById(orderId);
    if (!order) {
      console.error('Order not found:', orderId);
      return res.status(404).json({ message: "Order not found" });
    }

    console.log('Found order:', order);

    // Verify the order belongs to the current user
    if (order.user.toString() !== req.user._id.toString()) {
      console.error('User not authorized for order:', {
        orderUser: order.user.toString(),
        currentUser: req.user._id.toString()
      });
      return res.status(403).json({ message: "Not authorized to update this order" });
    }

    // Update payment details
    order.paymentStatus = "Paid";
    order.paidAt = new Date();
    order.paymentResult = {
      paypalOrderId: paypalOrderId,
      status: status,
      email: req.user.email,
    };

    console.log('Updating order with payment details:', {
      paymentStatus: order.paymentStatus,
      paidAt: order.paidAt,
      paymentResult: order.paymentResult
    });

    await order.save();

    console.log('Payment status updated successfully:', order);
    res.json({ 
      message: "Payment status updated successfully", 
      order: {
        _id: order._id,
        paymentStatus: order.paymentStatus,
        paidAt: order.paidAt,
        paymentResult: order.paymentResult
      }
    });
  } catch (err) {
    console.error('=== Payment Status Update Error ===');
    console.error('Error message:', err.message);
    console.error('Error stack:', err.stack);
    res.status(500).json({ message: err.message });
  }
};

/**
 * DELETE ORDER (Admin)
 */
export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    res.json({ message: "Order deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

import Order from "../models/Order.js";

/**
 * AI-BASED QUANTITY PREDICTION UTILITY
 * 
 * Uses a lightweight rule-based approach to predict reorder quantities
 * based on purchase history.
 * 
 * ALGORITHM:
 * 1. Fetch last N orders (default: 5) containing this product
 * 2. Extract quantities from each order
 * 3. Calculate average quantity
 * 4. Compare with most recent purchase
 * 5. Apply prediction rules based on product type (kg or count)
 * 
 * BENEFITS:
 * - No heavy ML dependencies
 * - Explainable predictions (can show reasoning to user)
 * - Fast computation
 * - Improves with more purchase history
 */

/**
 * Predict reorder quantity for a product based on user's purchase history
 * 
 * @param {string} userId - MongoDB user ID
 * @param {string} productId - MongoDB product ID
 * @param {string} quantityType - 'kg' or 'count'
 * @returns {Promise<object>} - { predictedQuantity, averageQuantity, lastQuantity, confidence }
 */
export const predictReorderQuantity = async (userId, productId, quantityType) => {
  const HISTORY_LIMIT = 5; // Look at last 5 orders
  const MIN_HISTORY_REQUIRED = 1; // Need at least 1 previous purchase
  
  try {
    // Step 1: Fetch user's orders containing this product, sorted by date (newest first)
    const orders = await Order.find({
      user: userId,
      'items.productId': productId
    })
      .sort({ purchaseDate: -1 })
      .limit(HISTORY_LIMIT)
      .lean(); // Use lean() for better performance

    // If no previous purchases, return null (can't predict)
    if (orders.length < MIN_HISTORY_REQUIRED) {
      return {
        hasPreviousPurchase: false,
        predictedQuantity: null,
        message: "No previous purchase history for this product"
      };
    }

    // Step 2: Extract quantities from each order for this product
    const quantities = [];
    for (const order of orders) {
      const item = order.items.find(
        (item) => item.productId.toString() === productId.toString()
      );
      if (item) {
        // Convert Decimal128 to regular number if needed
        const qty = typeof item.quantity === 'object' 
          ? parseFloat(item.quantity.toString()) 
          : item.quantity;
        quantities.push(qty);
      }
    }

    if (quantities.length === 0) {
      return {
        hasPreviousPurchase: false,
        predictedQuantity: null,
        message: "No matching quantities found"
      };
    }

    // Step 3: Calculate statistics
    const lastQuantity = quantities[0]; // Most recent purchase
    const averageQuantity =
      quantities.reduce((a, b) => a + b, 0) / quantities.length;
    
    // Standard deviation to measure consistency
    const variance =
      quantities.reduce((sum, qty) => sum + Math.pow(qty - averageQuantity, 2), 0) /
      quantities.length;
    const standardDeviation = Math.sqrt(variance);

    // Step 4: Apply prediction rules
    let predictedQuantity = Math.max(averageQuantity, lastQuantity);

    // RULE: For 'count' type, round to nearest integer
    if (quantityType === "count") {
      predictedQuantity = Math.round(predictedQuantity);
      // Ensure minimum of 1
      predictedQuantity = Math.max(1, predictedQuantity);
    } else if (quantityType === "kg") {
      // RULE: For 'kg' type, round to 2 decimal places
      predictedQuantity = Math.round(predictedQuantity * 100) / 100;
      // Ensure minimum of 0.1 kg
      predictedQuantity = Math.max(0.1, predictedQuantity);
    }

    // Step 5: Calculate confidence score
    // Higher consistency (lower std dev) = higher confidence
    const consistency = standardDeviation > 0 ? 1 - (standardDeviation / averageQuantity) : 1;
    const historySizeConfidence = Math.min(quantities.length / 5, 1); // Max at 5 orders
    const confidence = Math.round((consistency + historySizeConfidence) / 2 * 100);

    return {
      hasPreviousPurchase: true,
      predictedQuantity,
      averageQuantity: Math.round(averageQuantity * 100) / 100,
      lastQuantity,
      minQuantity: Math.min(...quantities),
      maxQuantity: Math.max(...quantities),
      orderCount: quantities.length,
      confidence,
      standardDeviation: Math.round(standardDeviation * 100) / 100,
      reasoning: generatePredictionReasoning(
        averageQuantity,
        lastQuantity,
        predictedQuantity,
        quantities.length,
        confidence
      )
    };
  } catch (error) {
    console.error("Error predicting reorder quantity:", error);
    throw new Error(`Prediction failed: ${error.message}`);
  }
};

/**
 * Generate human-readable explanation of the prediction
 * 
 * @param {number} average - Average quantity from history
 * @param {number} last - Last purchased quantity
 * @param {number} predicted - Final predicted quantity
 * @param {number} historyCount - Number of previous orders
 * @param {number} confidence - Confidence percentage
 * @returns {string} - Explanation text
 */
function generatePredictionReasoning(average, last, predicted, historyCount, confidence) {
  const parts = [];

  parts.push(`Based on your last ${historyCount} purchase${historyCount !== 1 ? 's' : ''}`);
  
  if (average === last) {
    parts.push(`you consistently order ${average} units`);
  } else if (last > average) {
    parts.push(`your recent order (${last}) was higher than your average (${average})`);
  } else {
    parts.push(`your recent order (${last}) was lower than your average (${average})`);
  }

  parts.push(`Recommending ${predicted} units (${confidence}% confidence)`);

  return parts.join(", ") + ".";
}

/**
 * Get detailed purchase history for a product
 * Useful for showing user their own trends
 * 
 * @param {string} userId - MongoDB user ID
 * @param {string} productId - MongoDB product ID
 * @param {number} limit - Number of orders to fetch (default: 10)
 * @returns {Promise<array>} - Array of purchase records
 */
export const getPurchaseHistory = async (userId, productId, limit = 10) => {
  try {
    const orders = await Order.find({
      user: userId,
      'items.productId': productId
    })
      .select('purchaseDate items totalAmount')
      .sort({ purchaseDate: -1 })
      .limit(limit)
      .lean();

    return orders.map((order) => {
      const item = order.items.find(
        (i) => i.productId.toString() === productId.toString()
      );
      return {
        purchaseDate: order.purchaseDate,
        quantity: typeof item.quantity === 'object'
          ? parseFloat(item.quantity.toString())
          : item.quantity,
        quantityType: item.quantityType,
        pricePerUnit: item.priceAtPurchase,
        totalItemPrice: item.totalItemPrice
      };
    });
  } catch (error) {
    console.error("Error fetching purchase history:", error);
    throw new Error(`Failed to fetch purchase history: ${error.message}`);
  }
};

/**
 * Calculate reorder trend for a product
 * Shows if customer is buying more or less over time
 * 
 * @param {string} userId - MongoDB user ID
 * @param {string} productId - MongoDB product ID
 * @returns {Promise<object>} - { trend, percentageChange, direction }
 */
export const calculateReorderTrend = async (userId, productId) => {
  try {
    const history = await getPurchaseHistory(userId, productId, 10);

    if (history.length < 2) {
      return {
        trend: "insufficient-data",
        message: "Need at least 2 purchases to calculate trend"
      };
    }

    const recentAvg =
      history.slice(0, Math.ceil(history.length / 2))
        .reduce((sum, h) => sum + h.quantity, 0) / Math.ceil(history.length / 2);
    
    const olderAvg =
      history.slice(Math.ceil(history.length / 2))
        .reduce((sum, h) => sum + h.quantity, 0) / Math.floor(history.length / 2);

    const percentageChange = ((recentAvg - olderAvg) / olderAvg * 100).toFixed(2);
    
    let trend, direction;
    if (Math.abs(percentageChange) < 5) {
      trend = "stable";
      direction = "→";
    } else if (percentageChange > 0) {
      trend = "increasing";
      direction = "↑";
    } else {
      trend = "decreasing";
      direction = "↓";
    }

    return {
      trend,
      direction,
      percentageChange: parseFloat(percentageChange),
      recentAverage: Math.round(recentAvg * 100) / 100,
      olderAverage: Math.round(olderAvg * 100) / 100
    };
  } catch (error) {
    console.error("Error calculating trend:", error);
    return { trend: "error", message: error.message };
  }
};

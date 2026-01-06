import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// Check if user can review a product (has purchased it)
export const canUserReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user._id;

    // Check if user has purchased this product
    const purchaseOrder = await Order.findOne({
      user: userId,
      'products.product': productId,
      paymentStatus: 'Paid'
    });

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ user: userId, product: productId });

    res.json({
      canReview: !!purchaseOrder && !existingReview,
      hasPurchased: !!purchaseOrder,
      hasReviewed: !!existingReview,
      purchaseDate: purchaseOrder ? purchaseOrder.createdAt : null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get reviews for a product with enhanced filtering
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { 
      page = 1, 
      limit = 10, 
      sortBy = 'createdAt', 
      order = 'desc',
      rating,
      verified,
      hasMedia,
      hasPhotos,
      hasVideos
    } = req.query;

    // Build filter object
    let filter = { product: productId };
    
    // Rating filter
    if (rating) {
      const ratings = rating.split(',').map(r => parseInt(r));
      filter.rating = { $in: ratings };
    }
    
    // Verified purchase filter
    if (verified === 'true') {
      filter.verifiedPurchase = true;
    }
    
    // Media filters
    if (hasMedia === 'true') {
      filter.$or = [
        { 'photos.0': { $exists: true } },
        { 'videos.0': { $exists: true } }
      ];
    }
    
    if (hasPhotos === 'true') {
      filter['photos.0'] = { $exists: true };
    }
    
    if (hasVideos === 'true') {
      filter['videos.0'] = { $exists: true };
    }

    const reviews = await Review.find(filter)
      .populate('user', 'name')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalReviews = await Review.countDocuments(filter);

    res.json({
      reviews,
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a review with media support
export const createReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, title, comment, pros, cons, wouldRecommend } = req.body;
    const userId = req.user._id;

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ user: userId, product: productId });
    if (existingReview) {
      return res.status(400).json({ message: "You have already reviewed this product" });
    }

    // IMPORTANT: Check if user has purchased this product - REQUIRED to create review
    const purchaseOrder = await Order.findOne({
      user: userId,
      'products.product': productId,
      paymentStatus: 'Paid'
    });

    // Enforce purchase requirement - only users who purchased can review
    if (!purchaseOrder) {
      return res.status(403).json({ 
        message: "You must purchase this product before you can write a review" 
      });
    }

    // Handle uploaded files
    const photos = [];
    const videos = [];
    
    if (req.files) {
      // Process photos
      if (req.files.photos) {
        const photoFiles = Array.isArray(req.files.photos) ? req.files.photos : [req.files.photos];
        photoFiles.forEach(file => {
          photos.push({
            url: file.path,
            filename: file.filename,
            uploadedAt: new Date()
          });
        });
      }
      
      // Process videos
      if (req.files.videos) {
        const videoFiles = Array.isArray(req.files.videos) ? req.files.videos : [req.files.videos];
        videoFiles.forEach(file => {
          videos.push({
            url: file.path,
            filename: file.filename,
            duration: 0, // Will be updated if video metadata is available
            uploadedAt: new Date()
          });
        });
      }
    }

    const review = new Review({
      user: userId,
      product: productId,
      rating,
      title,
      comment,
      photos,
      videos,
      pros: pros ? pros.split(',').map(p => p.trim()) : [],
      cons: cons ? cons.split(',').map(c => c.trim()) : [],
      wouldRecommend: wouldRecommend !== 'false',
      verifiedPurchase: !!purchaseOrder,
      purchaseDate: purchaseOrder ? purchaseOrder.createdAt : null
    });

    await review.save();

    // Update product review statistics
    await updateProductReviewStats(productId);

    // Populate user info before sending response
    await review.populate('user', 'name');

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a review with media support
export const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, title, comment, pros, cons, wouldRecommend, removePhotos, removeVideos } = req.body;
    const userId = req.user._id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Check if user owns this review
    if (review.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to update this review" });
    }

    // Update basic fields
    review.rating = rating;
    review.title = title;
    review.comment = comment;
    review.pros = pros ? pros.split(',').map(p => p.trim()) : review.pros;
    review.cons = cons ? cons.split(',').map(c => c.trim()) : review.cons;
    review.wouldRecommend = wouldRecommend !== undefined ? wouldRecommend !== 'false' : review.wouldRecommend;

    // Handle photo removal
    if (removePhotos) {
      const photosToRemove = removePhotos.split(',');
      review.photos = review.photos.filter(photo => !photosToRemove.includes(photo._id.toString()));
    }

    // Handle video removal
    if (removeVideos) {
      const videosToRemove = removeVideos.split(',');
      review.videos = review.videos.filter(video => !videosToRemove.includes(video._id.toString()));
    }

    // Handle new uploaded files
    if (req.files) {
      // Process new photos
      if (req.files.photos) {
        const photoFiles = Array.isArray(req.files.photos) ? req.files.photos : [req.files.photos];
        photoFiles.forEach(file => {
          review.photos.push({
            url: file.path,
            filename: file.filename,
            uploadedAt: new Date()
          });
        });
      }
      
      // Process new videos
      if (req.files.videos) {
        const videoFiles = Array.isArray(req.files.videos) ? req.files.videos : [req.files.videos];
        videoFiles.forEach(file => {
          review.videos.push({
            url: file.path,
            filename: file.filename,
            duration: 0,
            uploadedAt: new Date()
          });
        });
      }
    }

    await review.save();

    // Update product review statistics
    await updateProductReviewStats(review.product);

    await review.populate('user', 'name');

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a review
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user._id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Check if user owns this review or is admin
    if (review.user.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Not authorized to delete this review" });
    }

    const productId = review.product;
    await Review.findByIdAndDelete(reviewId);

    // Update product review statistics
    await updateProductReviewStats(productId);

    res.json({ message: "Review deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mark review as helpful
export const markHelpful = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user._id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Check if user already marked this review as helpful
    const alreadyHelpful = review.helpful.some(h => h.user.toString() === userId.toString());
    
    if (alreadyHelpful) {
      // Remove helpful mark
      review.helpful = review.helpful.filter(h => h.user.toString() !== userId.toString());
      review.helpfulCount = review.helpful.length;
    } else {
      // Add helpful mark
      review.helpful.push({ user: userId });
      review.helpfulCount = review.helpful.length;
    }

    await review.save();

    res.json({ 
      helpful: !alreadyHelpful,
      helpfulCount: review.helpfulCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user's reviews
export const getUserReviews = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    const reviews = await Review.find({ user: userId })
      .populate('product', 'name imageUrl')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalReviews = await Review.countDocuments({ user: userId });

    res.json({
      reviews,
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper function to update product review statistics
const updateProductReviewStats = async (productId) => {
  try {
    const reviews = await Review.find({ product: productId });
    
    if (reviews.length === 0) {
      await Product.findByIdAndUpdate(productId, {
        averageRating: 0,
        reviewCount: 0,
        ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      });
      return;
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = (totalRating / reviews.length).toFixed(1);

    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      ratingDistribution[review.rating]++;
    });

    await Product.findByIdAndUpdate(productId, {
      averageRating: parseFloat(averageRating),
      reviewCount: reviews.length,
      ratingDistribution
    });
  } catch (error) {
    console.error('Error updating product review stats:', error);
  }
};

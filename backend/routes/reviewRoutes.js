import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { reviewUpload } from "../middleware/upload.js";
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  markHelpful,
  getUserReviews,
  canUserReview
} from "../controllers/reviewController.js";

const router = express.Router();

// Public routes
router.get("/product/:productId", getProductReviews);

// Protected routes
router.use(protect);

router.get("/my-reviews", getUserReviews);

// Check if user can review a product
router.get("/can-review/:productId", canUserReview);

// Review routes with media upload support
router.post("/product/:productId", 
  reviewUpload.fields([
    { name: 'photos', maxCount: 5 },
    { name: 'videos', maxCount: 3 }
  ]), 
  createReview
);

router.put("/:reviewId", 
  reviewUpload.fields([
    { name: 'photos', maxCount: 5 },
    { name: 'videos', maxCount: 3 }
  ]), 
  updateReview
);

router.delete("/:reviewId", deleteReview);
router.post("/:reviewId/helpful", markHelpful);

export default router;

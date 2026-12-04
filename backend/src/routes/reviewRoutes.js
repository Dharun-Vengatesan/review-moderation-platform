const express = require('express');
const { createReview, getMyReviews } = require('../controllers/reviewController');
const { authenticateJWT, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('USER'));

router.post('/', createReview);
router.get('/my', getMyReviews);

module.exports = router;

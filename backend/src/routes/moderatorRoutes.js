const express = require('express');
const { getAllReviews, updateReviewStatus } = require('../controllers/moderatorController');
const { authenticateJWT, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('MODERATOR'));

router.get('/', getAllReviews);
router.patch('/:id', updateReviewStatus);

module.exports = router;

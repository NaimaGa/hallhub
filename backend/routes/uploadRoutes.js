const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { createSignedUpload } = require('../services/cloudinary');

const router = express.Router();

router.post('/signature', protect, (req, res, next) => {
  const { assetType } = req.body;
  if (
    assetType !== 'avatar' &&
    !['hotel_owner', 'admin'].includes(req.user.role)
  ) {
    return res.status(403).json({ message: 'Only hotel owners can upload hall media' });
  }

  try {
    return res.status(200).json(createSignedUpload(assetType));
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

const express = require('express');
const { handleUploadPresigned } = require('@vercel/blob/client');
const { protect } = require('../middleware/authMiddleware');
const { createSignedBlobUpload } = require('../services/blob');

const router = express.Router();

router.post(
  '/presigned',
  (req, res, next) => {
    if (req.body?.type === 'blob.upload-completed') {
      return next();
    }
    return protect(req, res, next);
  },
  async (req, res, next) => {
    try {
      const result = await handleUploadPresigned({
        body: req.body,
        request: req,
        getSignedToken: (pathname, clientPayload) =>
          createSignedBlobUpload(pathname, clientPayload, req.user?.role),
      });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

module.exports = router;

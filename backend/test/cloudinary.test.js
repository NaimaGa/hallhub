const assert = require('node:assert/strict');
const test = require('node:test');
const cloudinary = require('cloudinary').v2;

process.env.CLOUDINARY_CLOUD_NAME = 'hallhub-test';
process.env.CLOUDINARY_API_KEY = 'test-api-key';
process.env.CLOUDINARY_API_SECRET = 'test-api-secret';

const {
  createSignedUpload,
  isCloudinaryAssetUrl,
} = require('../services/cloudinary');

test('only accepts upload URLs from the configured Cloudinary account and type', () => {
  assert.equal(
    isCloudinaryAssetUrl(
      'https://res.cloudinary.com/hallhub-test/image/upload/v123/hallhub/halls/photo.jpg',
      'image'
    ),
    true
  );
  assert.equal(
    isCloudinaryAssetUrl(
      'https://res.cloudinary.com/another-cloud/image/upload/photo.jpg',
      'image'
    ),
    false
  );
  assert.equal(
    isCloudinaryAssetUrl(
      'https://res.cloudinary.com/hallhub-test/video/upload/clip.mp4',
      'image'
    ),
    false
  );
});

test('creates signed uploads for supported media types only', () => {
  const upload = createSignedUpload('hall-video');
  const expectedSignature = cloudinary.utils.api_sign_request(
    {
      folder: upload.folder,
      public_id: upload.publicId,
      timestamp: upload.timestamp,
    },
    process.env.CLOUDINARY_API_SECRET
  );

  assert.equal(upload.resourceType, 'video');
  assert.equal(upload.folder, 'hallhub/halls');
  assert.equal(upload.signature, expectedSignature);
  assert.equal(
    upload.uploadUrl,
    'https://api.cloudinary.com/v1_1/hallhub-test/video/upload'
  );
  assert.throws(() => createSignedUpload('other'), {
    message: 'Unsupported upload type',
  });
});

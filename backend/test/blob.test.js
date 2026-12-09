const assert = require('node:assert/strict');
const test = require('node:test');

const {
  getUploadPolicy,
  isBlobAssetUrl,
} = require('../services/blob');

test('upload policies enforce paths, types, size limits, and roles', () => {
  const avatar = getUploadPolicy(
    'avatar',
    'hallhub/avatars/123e4567-e89b-12d3-a456-426614174000.jpg',
    'customer'
  );
  assert.deepEqual(avatar.allowedContentTypes, [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  assert.equal(avatar.maximumSizeInBytes, 5 * 1024 * 1024);

  const hallVideo = getUploadPolicy(
    'hall-video',
    'hallhub/halls/123e4567-e89b-12d3-a456-426614174000.mov',
    'hotel_owner'
  );
  assert.deepEqual(hallVideo.allowedContentTypes, [
    'video/mp4',
    'video/webm',
    'video/quicktime',
  ]);
  assert.equal(hallVideo.maximumSizeInBytes, 25 * 1024 * 1024);

  assert.throws(
    () =>
      getUploadPolicy(
        'hall-image',
        'hallhub/halls/photo.jpg',
        'customer'
      ),
    { status: 403 }
  );
  assert.throws(
    () =>
      getUploadPolicy(
        'avatar',
        'hallhub/halls/photo.jpg',
        'customer'
      ),
    { status: 400 }
  );
  assert.throws(
    () =>
      getUploadPolicy(
        'hall-image',
        'hallhub/halls/../../outside.jpg',
        'hotel_owner'
      ),
    { status: 400 }
  );
  assert.throws(
    () => getUploadPolicy('toString', 'hallhub/halls/photo.jpg', 'admin'),
    { status: 400 }
  );
});

test('only public Blob URLs for supported HallHub media paths are accepted', () => {
  assert.equal(
    isBlobAssetUrl(
      'https://store123.public.blob.vercel-storage.com/hallhub/halls/photo-random.jpg',
      'image',
      'halls'
    ),
    true
  );
  assert.equal(
    isBlobAssetUrl(
      'https://store123.public.blob.vercel-storage.com/hallhub/halls/clip.mp4',
      'image',
      'halls'
    ),
    false
  );
  assert.equal(
    isBlobAssetUrl(
      'https://other.example/hallhub/halls/photo.jpg',
      'image',
      'halls'
    ),
    false
  );
  assert.equal(
    isBlobAssetUrl(
      'https://store123.public.blob.vercel-storage.com/hallhub/avatars/clip.mp4'
    ),
    false
  );
  assert.equal(
    isBlobAssetUrl(
      'https://store123.public.blob.vercel-storage.com/hallhub/avatars/photo.jpg',
      'image',
      'halls'
    ),
    false
  );
});

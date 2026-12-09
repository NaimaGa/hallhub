const fs = require('fs');
const path = require('path');
const { del, issueSignedToken } = require('@vercel/blob');

const MAX_HALL_MEDIA_SIZE = 25 * 1024 * 1024;
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const UPLOAD_URL_TTL = 10 * 60 * 1000;

const uploadTypes = {
  avatar: {
    folder: 'avatars',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maximumSizeInBytes: MAX_AVATAR_SIZE,
    roles: null,
  },
  'hall-image': {
    folder: 'halls',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maximumSizeInBytes: MAX_HALL_MEDIA_SIZE,
    roles: ['hotel_owner', 'admin'],
  },
  'hall-video': {
    folder: 'halls',
    contentTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
    extensions: ['mp4', 'webm', 'mov'],
    maximumSizeInBytes: MAX_HALL_MEDIA_SIZE,
    roles: ['hotel_owner', 'admin'],
  },
};

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getUploadPolicy = (assetType, pathname, role) => {
  const policy = Object.prototype.hasOwnProperty.call(uploadTypes, assetType)
    ? uploadTypes[assetType]
    : null;
  if (!policy) {
    throw createError('Unsupported upload type', 400);
  }

  if (policy.roles && !policy.roles.includes(role)) {
    throw createError('Only hotel owners can upload hall media', 403);
  }

  const match =
    typeof pathname === 'string' &&
    pathname.match(
      /^hallhub\/(avatars|halls)\/([A-Za-z0-9_-]+)\.([A-Za-z0-9]+)$/i
    );
  const extension = match?.[3]?.toLowerCase();
  const expectedFolder = assetType === 'avatar' ? 'avatars' : 'halls';
  if (
    !match ||
    match[1].toLowerCase() !== expectedFolder ||
    !policy.extensions.includes(extension)
  ) {
    throw createError('Invalid upload path or file type', 400);
  }

  return {
    allowedContentTypes: policy.contentTypes,
    maximumSizeInBytes: policy.maximumSizeInBytes,
  };
};

const createSignedBlobUpload = async (pathname, assetType, role) => {
  const policy = getUploadPolicy(assetType, pathname, role);
  const validUntil = Date.now() + UPLOAD_URL_TTL;
  const token = await issueSignedToken({
    pathname,
    operations: ['put'],
    allowedContentTypes: policy.allowedContentTypes,
    maximumSizeInBytes: policy.maximumSizeInBytes,
    validUntil,
  });

  return {
    token,
    urlOptions: {
      ...policy,
      validUntil,
      addRandomSuffix: true,
      allowOverwrite: false,
    },
  };
};

const isBlobAssetUrl = (value, resourceType, expectedFolder) => {
  if (typeof value !== 'string') return false;

  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      !/^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname)
    ) {
      return false;
    }

    const match = url.pathname.match(
      /^\/hallhub\/(avatars|halls)\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|mp4|webm|mov)$/i
    );
    if (!match) return false;

    const folder = match[1].toLowerCase();
    const extension = match[2].toLowerCase();
    const isVideo = ['mp4', 'webm', 'mov'].includes(extension);
    if (expectedFolder && folder !== expectedFolder) return false;
    if (resourceType === 'image' && isVideo) return false;
    if (resourceType === 'video' && !isVideo) return false;
    if (folder === 'avatars' && isVideo) return false;
    return true;
  } catch {
    return false;
  }
};

const deleteStoredMedia = async (urls = [], folder) => {
  const expectedFolder = folder === 'avatars' ? 'avatars' : 'halls';
  const blobUrls = urls.filter((url) =>
    isBlobAssetUrl(url, undefined, expectedFolder)
  );
  const localMedia = urls.filter(
    (url) =>
      typeof url === 'string' &&
      url.startsWith(`/uploads/${folder}/`)
  );

  const results = await Promise.allSettled([
    ...blobUrls.map((url) => del(url)),
    ...localMedia.map(async (url) =>
      await fs.promises.unlink(
        path.join(__dirname, '..', 'uploads', folder, path.basename(url))
      )
    ),
  ]);

  results.forEach((result, index) => {
    if (
      result.status === 'rejected' &&
      result.reason?.code !== 'ENOENT'
    ) {
      const mediaUrl = [...blobUrls, ...localMedia][index];
      console.error(`Failed to delete stored media ${mediaUrl}:`, result.reason);
    }
  });
};

module.exports = {
  createSignedBlobUpload,
  deleteStoredMedia,
  getUploadPolicy,
  isBlobAssetUrl,
};

const { randomUUID } = require('crypto');
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

const getConfig = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error(
      'Cloudinary uploads require CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET'
    );
    error.status = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  return { cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY };
};

const isCloudinaryAssetUrl = (value, resourceType) => {
  if (typeof value !== 'string') return false;

  try {
    const { cloudName } = getConfig();
    const url = new URL(value);
    const typePattern = resourceType || '(image|video)';
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      new RegExp(`^/${cloudName}/${typePattern}/upload/`).test(url.pathname)
    );
  } catch {
    return false;
  }
};

const createSignedUpload = (assetType) => {
  const { cloudName, apiKey } = getConfig();
  const uploadOptions = {
    'hall-image': { folder: 'hallhub/halls', resourceType: 'image' },
    'hall-video': { folder: 'hallhub/halls', resourceType: 'video' },
    avatar: { folder: 'hallhub/avatars', resourceType: 'image' },
  }[assetType];

  if (!uploadOptions) {
    const error = new Error('Unsupported upload type');
    error.status = 400;
    throw error;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = randomUUID();
  const params = {
    folder: uploadOptions.folder,
    public_id: publicId,
    timestamp,
  };

  return {
    apiKey,
    cloudName,
    folder: params.folder,
    publicId,
    resourceType: uploadOptions.resourceType,
    signature: cloudinary.utils.api_sign_request(
      params,
      process.env.CLOUDINARY_API_SECRET
    ),
    timestamp,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${uploadOptions.resourceType}/upload`,
  };
};

const uploadBufferToCloudinary = (buffer, folder, resourceType) =>
  new Promise((resolve, reject) => {
    getConfig();
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error('Cloudinary returned no upload result'));
        return resolve(result);
      }
    );
    stream.end(buffer);
  });

const getCloudinaryAsset = (value) => {
  if (typeof value !== 'string') return null;

  try {
    const { cloudName } = getConfig();
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'res.cloudinary.com' ||
      !url.pathname.startsWith(`/${cloudName}/`)
    ) {
      return null;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    const uploadIndex = parts.indexOf('upload');
    const resourceType = parts[1];
    if (
      uploadIndex < 0 ||
      !['image', 'video'].includes(resourceType) ||
      parts[0] !== cloudName
    ) {
      return null;
    }

    const assetParts = parts.slice(uploadIndex + 1);
    if (assetParts[0] && /^v\d+$/.test(assetParts[0])) {
      assetParts.shift();
    }
    if (!assetParts.length) return null;

    const lastPart = assetParts[assetParts.length - 1];
    assetParts[assetParts.length - 1] = lastPart.replace(/\.[^.]+$/, '');
    return { publicId: assetParts.join('/'), resourceType };
  } catch {
    return null;
  }
};

const deleteCloudinaryAssets = async (urls = []) => {
  const assets = urls.map(getCloudinaryAsset).filter(Boolean);
  if (!assets.length) return;

  getConfig();
  const results = await Promise.allSettled(
    assets.map(({ publicId, resourceType }) =>
      cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
    )
  );

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(
        `Failed to delete Cloudinary asset ${assets[index].publicId}:`,
        result.reason
      );
    }
  });
};

const deleteStoredMedia = async (urls = [], folder) => {
  const cloudinaryUrls = urls.filter((url) => isCloudinaryAssetUrl(url));
  await deleteCloudinaryAssets(cloudinaryUrls);

  const localMedia = urls.filter(
    (url) =>
      typeof url === 'string' &&
      url.startsWith(`/uploads/${folder}/`)
  );
  await Promise.all(
    localMedia.map(async (url) => {
      try {
        await fs.promises.unlink(
          path.join(__dirname, '..', 'uploads', folder, path.basename(url))
        );
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error(`Failed to delete local media ${url}:`, error);
        }
      }
    })
  );
};

module.exports = {
  createSignedUpload,
  deleteCloudinaryAssets,
  deleteStoredMedia,
  isCloudinaryAssetUrl,
  uploadBufferToCloudinary,
};

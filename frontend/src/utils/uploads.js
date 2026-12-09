import { uploadPresigned } from '@vercel/blob/client';

import { API_BASE, getToken } from './auth';

export const blobUploadsEnabled =
  import.meta.env.VITE_MEDIA_UPLOAD_MODE === 'blob';

export const uploadAsset = async (file, assetType) => {
  const extensionsByType = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
  };
  const extension = extensionsByType[file.type];
  if (!extension) {
    throw new Error('Unsupported media file type');
  }

  const folders = {
    avatar: 'avatars',
    'hall-image': 'halls',
    'hall-video': 'halls',
  };
  const folder = folders[assetType];
  if (!folder) {
    throw new Error('Unsupported upload type');
  }

  const token = getToken();
  if (!token) {
    throw new Error('Sign in before uploading media');
  }

  const upload = await uploadPresigned(
    `hallhub/${folder}/${crypto.randomUUID()}.${extension}`,
    file,
    {
      access: 'public',
      handleUploadUrl: `${API_BASE}/api/uploads/presigned`,
      clientPayload: assetType,
      headers: { Authorization: `Bearer ${token}` },
      contentType: file.type === 'image/jpg' ? 'image/jpeg' : file.type,
    }
  );

  return upload.url;
};

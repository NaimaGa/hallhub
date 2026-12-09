import axios from 'axios';

import api from './api';

export const cloudinaryUploadsEnabled =
  import.meta.env.VITE_MEDIA_UPLOAD_MODE === 'cloudinary';

export const uploadAsset = async (file, assetType) => {
  const { data: upload } = await api.post('/api/uploads/signature', {
    assetType,
  });
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', upload.apiKey);
  body.append('folder', upload.folder);
  body.append('public_id', upload.publicId);
  body.append('timestamp', String(upload.timestamp));
  body.append('signature', upload.signature);

  const { data } = await axios.post(upload.uploadUrl, body);
  if (!data.secure_url) {
    throw new Error('Cloudinary did not return an uploaded file URL');
  }
  return data.secure_url;
};

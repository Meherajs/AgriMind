import { Cloudinary } from '@cloudinary/url-gen';

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';

if (!cloudName) {
  console.warn(
    'VITE_CLOUDINARY_CLOUD_NAME is not set. Cloudinary uploads will be disabled.\n' +
    'Create a .env file with VITE_CLOUDINARY_CLOUD_NAME to enable Cloudinary.'
  );
}

// Create and export Cloudinary instance (null if not configured)
export const cld = cloudName ? new Cloudinary({ cloud: { cloudName } }) : null;

// Export upload preset for convenience
export const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';

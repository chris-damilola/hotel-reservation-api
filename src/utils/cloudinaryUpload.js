import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (fileBuffer, folder) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `hotel-reservation-api/${folder}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(fileBuffer);
  });
};

// Upload multiple images
export const uploadMultipleToCloudinary = async (files, folder) => {
  const uploadedImages = [];

  try {
    for (const file of files || []) {
      const image = await uploadToCloudinary(file.buffer, folder);
      uploadedImages.push(image);
    }

    return uploadedImages;
  } catch (error) {
    // Clean up images already uploaded if another upload fails
    await Promise.allSettled(
      uploadedImages.map((image) =>
        cloudinary.uploader.destroy(image.publicId),
      ),
    );

    throw error;
  }
};

export default uploadToCloudinary;

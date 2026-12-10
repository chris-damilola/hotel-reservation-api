import cloudinary from "../config/cloudinary.js";
import logger from "../config/logger.js";
import AppError from "./AppError.js";

export function reconcileImages(existingImages = [], existingPublicIds = [], requestedImages) {
  const imagesToKeep = requestedImages ?? existingImages;
  const keepCounts = new Map();

  for (const image of imagesToKeep) {
    if (!existingImages.includes(image)) {
      throw new AppError("The image list contains a photo not attached to this item", 400);
    }

    keepCounts.set(image, (keepCounts.get(image) || 0) + 1);
  }

  const retainedIndexes = [];
  existingImages.forEach((image, index) => {
    const remainingCount = keepCounts.get(image) || 0;
    if (remainingCount > 0) {
      retainedIndexes.push(index);
      keepCounts.set(image, remainingCount - 1);
    }
  });

  if ([...keepCounts.values()].some((count) => count > 0)) {
    throw new AppError("The image list contains duplicate photos", 400);
  }

  const retainedIndexSet = new Set(retainedIndexes);
  return {
    images: retainedIndexes.map((index) => existingImages[index]),
    imagePublicIds: retainedIndexes
      .map((index) => existingPublicIds[index])
      .filter(Boolean),
    removedPublicIds: existingPublicIds.filter(
      (publicId, index) => publicId && !retainedIndexSet.has(index),
    ),
  };
}

export async function removeCloudinaryImages(publicIds, itemType) {
  const results = await Promise.allSettled(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId)),
  );

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      logger.error(
        { err: result.reason, publicId: publicIds[index] },
        `Failed to remove an obsolete ${itemType} image from Cloudinary`,
      );
    } else if (result.value?.result === "error") {
      logger.error(
        { publicId: publicIds[index], result: result.value },
        `Failed to remove an obsolete ${itemType} image from Cloudinary`,
      );
    }
  });
}

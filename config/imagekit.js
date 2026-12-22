import ImageKit, { toFile } from "@imagekit/nodejs";

export const imagekitConfig = {
  publicKey: process.env.PUBLIK_KEY || process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.PRIVATE_KEY || process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.ENDPOINT_URL || process.env.IMAGEKIT_URL_ENDPOINT,
};

const imagekit = new ImageKit({
  privateKey: imagekitConfig.privateKey,
});

/** Upload a Multer memory file buffer to ImageKit under /products. */
export const uploadToImageKit = async (file) => {
  const fileForUpload = await toFile(file.buffer, file.originalname, {
    type: file.mimetype,
  });

  return imagekit.files.upload({
    file: fileForUpload,
    fileName: `${Date.now()}-${file.originalname}`,
    folder: "/products",
  });
};

/** Delete an existing file from ImageKit without failing the main request. */
export const deleteFromImageKit = async (fileId) => {
  if (!fileId) return;
  try {
    await imagekit.files.delete(fileId);
  } catch (error) {
    console.error("ImageKit delete failed:", error.message);
  }
};

export default imagekit;

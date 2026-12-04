import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import r2Client from "../config/r2.js";
import crypto from "crypto";

// Upload a single buffer to R2, returns { url, key }
export const uploadToR2 = async (fileBuffer, mimetype, originalName) => {
  const fileExtension = originalName.split(".").pop();
  const key = `properties/${crypto.randomBytes(16).toString("hex")}.${fileExtension}`;

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
    Body: fileBuffer,
    ContentType: mimetype,
  });

  await r2Client.send(command);

  return {
    url: `${process.env.R2_PUBLIC_URL}/${key}`,
    key,
  };
};

// Delete a single object by key
export const deleteFromR2 = async (key) => {
  const command = new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
  });
  await r2Client.send(command);
};
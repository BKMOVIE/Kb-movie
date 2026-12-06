import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const PUBLIC = () => process.env.R2_PUBLIC_URL.replace(/\/$/, '');

// Returns a one-hour upload link the admin's browser PUTs the file to, and the file's public URL.
export async function createUploadUrl(filename, contentType, folder) {
  const safe = filename.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').slice(-80);
  const key = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safe}`;
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, ContentType: contentType }),
    { expiresIn: 3600 }
  );
  return { uploadUrl, publicUrl: `${PUBLIC()}/${key}` };
}

export async function deleteByUrl(url) {
  if (!url || !url.startsWith(PUBLIC())) return;
  const key = url.slice(PUBLIC().length + 1);
  await client.send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key })).catch(() => {});
}

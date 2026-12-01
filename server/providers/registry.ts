import crypto from 'node:crypto';
import { UTApi } from 'uploadthing/server';
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

/**
 * Adapter registry (tm-hub `connections/providers` pattern, Mongo-backed in
 * tm-lingo). A provider definition names an adapter; the adapter owns
 * normalization plus the real test/put/remove calls, so S3-family providers and
 * REST providers (Cloudinary) share one storage manager.
 */

export interface NormalizedStorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  publicBaseUrl: string;
  pathPrefix: string;
}

export interface StorageAdapterContext extends NormalizedStorageConfig {
  credentials: { accessKeyId: string; secretAccessKey: string };
}

export interface StoragePutInput {
  relativeKey: string;
  buffer: Buffer;
  contentType: string;
}

export interface StoragePutResult {
  objectKey: string;
  publicUrl: string;
}

export interface StorageAdapter {
  key: string;
  normalize(values: Record<string, string>): NormalizedStorageConfig;
  test(context: StorageAdapterContext): Promise<void>;
  put(context: StorageAdapterContext, input: StoragePutInput): Promise<StoragePutResult>;
  remove(
    context: StorageAdapterContext,
    objectKeys: string[]
  ): Promise<{ removed: string[] }>;
  /** Streams one object back to the app, for buckets without public URLs. */
  read?(
    context: StorageAdapterContext,
    objectKey: string
  ): Promise<{ body: Buffer; contentType?: string }>;
}

function trimSlashes(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

/** SDK endpoints need a scheme; admins often paste `s3.<region>.backblazeb2.com` bare. */
function withScheme(value: string): string {
  const trimmed = trimSlashes(value);
  if (!trimmed) return '';
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function normalizePrefix(value?: string): string {
  return (value ?? 'media').trim().replace(/^\/+|\/+$/g, '');
}

function buildS3Client(config: {
  endpoint: string;
  region: string;
  credentials: { accessKeyId: string; secretAccessKey: string };
}): S3Client {
  return new S3Client({
    region: config.region || 'auto',
    // Tolerates connections saved before bare hosts were normalized.
    endpoint: withScheme(config.endpoint),
    forcePathStyle: true,
    credentials: config.credentials,
  });
}

function s3ClientFor(context: StorageAdapterContext): S3Client {
  return buildS3Client({
    endpoint: context.endpoint,
    region: context.region,
    credentials: context.credentials,
  });
}

function objectKeyFor(context: StorageAdapterContext, relativeKey: string): string {
  const clean = relativeKey.replace(/\.\./g, '').replace(/^\/+/, '');
  return context.pathPrefix ? `${context.pathPrefix}/${clean}` : clean;
}

const s3Adapter: StorageAdapter = {
  key: 's3',
  normalize(values) {
    const endpoint = withScheme(values.endpoint ?? '');
    const bucket = (values.bucket ?? '').trim();
    if (!endpoint) throw new Error('Endpoint URL is required for this storage provider.');
    if (!bucket) throw new Error('Bucket name is required for this storage provider.');
    const region = (values.region ?? '').trim();
    return {
      endpoint,
      region: region || 'us-east-1',
      bucket,
      // Empty means "not public": uploads then get an app-proxied URL.
      publicBaseUrl: withScheme(values.publicBaseUrl ?? ''),
      pathPrefix: normalizePrefix(values.pathPrefix),
    };
  },
  async test(context) {
    const s3 = s3ClientFor(context);
    await s3.send(new HeadBucketCommand({ Bucket: context.bucket }));
  },
  async put(context, input) {
    const s3 = s3ClientFor(context);
    const objectKey = objectKeyFor(context, input.relativeKey);
    await s3.send(
      new PutObjectCommand({
        Bucket: context.bucket,
        Key: objectKey,
        Body: input.buffer,
        ContentType: input.contentType,
      })
    );
    return {
      objectKey,
      publicUrl: context.publicBaseUrl
        ? `${context.publicBaseUrl.replace(/\/+$/, '')}/${objectKey}`
        : '',
    };
  },
  async read(context, objectKey) {
    const s3 = s3ClientFor(context);
    const res = await s3.send(
      new GetObjectCommand({ Bucket: context.bucket, Key: objectKey })
    );
    if (!res.Body) throw new Error('Object body is empty.');
    return {
      body: Buffer.from(await res.Body.transformToByteArray()),
      contentType: res.ContentType,
    };
  },
  async remove(context, objectKeys) {
    const s3 = s3ClientFor(context);
    const removed: string[] = [];
    const keys = objectKeys.filter(Boolean);
    for (let i = 0; i < keys.length; i += 900) {
      const batch = keys.slice(i, i + 900);
      try {
        await s3.send(
          new DeleteObjectsCommand({
            Bucket: context.bucket,
            Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
          })
        );
        removed.push(...batch);
      } catch {
        // Fall back to per-object deletes when the batch API is unavailable.
        for (const key of batch) {
          try {
            await s3.send(new DeleteObjectCommand({ Bucket: context.bucket, Key: key }));
            removed.push(key);
          } catch {
            // keep the record so the admin can retry the purge
          }
        }
      }
    }
    return { removed };
  },
};

const supabaseAdapter: StorageAdapter = {
  ...s3Adapter,
  key: 'supabase',
  normalize(values) {
    const projectUrl = withScheme(values.projectUrl ?? '');
    const bucket = (values.bucket ?? '').trim();
    if (!projectUrl) throw new Error('Supabase Project URL is required.');
    if (!bucket) throw new Error('Supabase Storage bucket name is required.');
    const endpoint = `${projectUrl}/storage/v1/s3`;
    return {
      endpoint,
      region: (values.region ?? '').trim() || 'us-east-1',
      bucket,
      publicBaseUrl:
        trimSlashes(values.publicBaseUrl ?? '') ||
        `${projectUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}`,
      pathPrefix: normalizePrefix(values.pathPrefix),
    };
  },
};

/** Cloudinary does not speak S3: uploads go to /auto/upload, deletes to /destroy. */
const cloudinaryAdapter: StorageAdapter = {
  key: 'cloudinary',
  normalize(values) {
    const cloudName = (values.cloudName ?? values.bucket ?? '').trim();
    if (!cloudName) throw new Error('Cloudinary cloud name is required.');
    return {
      endpoint: `https://api.cloudinary.com/v1_1/${cloudName}`,
      region: (values.region ?? '').trim() || 'global',
      bucket: cloudName,
      publicBaseUrl:
        trimSlashes(values.publicBaseUrl ?? '') ||
        `https://res.cloudinary.com/${cloudName}`,
      pathPrefix: normalizePrefix(values.pathPrefix),
    };
  },
  async test(context) {
    const auth = Buffer.from(
      `${context.credentials.accessKeyId}:${context.credentials.secretAccessKey}`
    ).toString('base64');
    const res = await fetch(`${context.endpoint}/resources/image?max_results=1`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(
        `Cloudinary rejected the credentials (${res.status}). ${
          detail.slice(0, 200) || ''
        }`.trim()
      );
    }
  },
  async put(context, input) {
    const objectKey = objectKeyFor(context, input.relativeKey);
    const dotIndex = objectKey.lastIndexOf('.');
    const publicId = dotIndex > 0 ? objectKey.slice(0, dotIndex) : objectKey;
    const format = dotIndex > 0 ? objectKey.slice(dotIndex + 1).toLowerCase() : '';
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signed: Record<string, string> = { public_id: publicId, timestamp };
    if (format) signed.format = format;
    const signature = signCloudinaryParams(
      signed,
      context.credentials.secretAccessKey
    );

    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(input.buffer)], { type: input.contentType }),
      objectKey.split('/').pop() || 'upload'
    );
    form.append('api_key', context.credentials.accessKeyId);
    form.append('timestamp', timestamp);
    form.append('public_id', publicId);
    if (format) form.append('format', format);
    form.append('signature', signature);

    const res = await fetch(`${context.endpoint}/auto/upload`, {
      method: 'POST',
      body: form,
    });
    const payload = (await res.json().catch(() => ({}))) as {
      secure_url?: string;
      url?: string;
      public_id?: string;
      resource_type?: string;
      error?: { message?: string };
    };
    if (!res.ok || !payload.public_id) {
      throw new Error(
        payload.error?.message || `Cloudinary upload failed (${res.status})`
      );
    }
    const resourceType = payload.resource_type || 'raw';
    return {
      objectKey: `${resourceType}:${payload.public_id}`,
      publicUrl:
        payload.secure_url ||
        payload.url ||
        `${context.publicBaseUrl}/${payload.public_id}`,
    };
  },
  async remove(context, objectKeys) {
    const removed: string[] = [];
    for (const rawKey of objectKeys.filter(Boolean)) {
      const separator = rawKey.indexOf(':');
      const preferred =
        separator > 0 ? rawKey.slice(0, separator) : 'image';
      const publicId = separator > 0 ? rawKey.slice(separator + 1) : rawKey;
      const types = [preferred, 'image', 'video', 'raw'].filter(
        (type, index, list) => list.indexOf(type) === index
      );
      for (const resourceType of types) {
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const signature = signCloudinaryParams(
          { public_id: publicId, timestamp },
          context.credentials.secretAccessKey
        );
        const form = new URLSearchParams({
          public_id: publicId,
          timestamp,
          api_key: context.credentials.accessKeyId,
          signature,
        });
        try {
          const res = await fetch(
            `${context.endpoint}/${resourceType}/destroy`,
            { method: 'POST', body: form }
          );
          const payload = (await res.json().catch(() => ({}))) as {
            result?: string;
          };
          if (res.ok && (payload.result === 'ok' || payload.result === 'not found')) {
            removed.push(rawKey);
            break;
          }
        } catch {
          // try the next resource type
        }
      }
    }
    return { removed };
  },
};

function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string
): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`).digest('hex');
}

const uploadthingAdapter: StorageAdapter = {
  key: 'uploadthing',
  normalize(values) {
    const token = (values.uploadthingToken ?? '').trim();
    if (!token) throw new Error('UploadThing token is required.');
    // Derive a pseudo-endpoint/public base from the token's appId.
    let appId = '';
    try {
      const decoded = JSON.parse(
        Buffer.from(token.split('.')[1] ?? '', 'base64').toString('utf8')
      ) as { appId?: string; app?: string };
      appId = decoded.appId ?? decoded.app ?? '';
    } catch {
      // Token may not be a JWT; fall back to a placeholder.
    }
    const publicBaseUrl = appId
      ? `https://${appId}.ufs.sh`
      : 'https://ufs.sh';
    return {
      endpoint: 'https://uploadthing.com',
      region: 'global',
      bucket: appId || 'uploadthing',
      publicBaseUrl,
      pathPrefix: normalizePrefix(values.pathPrefix),
    };
  },
  async test(context) {
    const token = context.credentials.accessKeyId;
    const utapi = new UTApi({ token });
    await utapi.getUsageInfo();
  },
  async put(context, input) {
    const token = context.credentials.accessKeyId;
    const utapi = new UTApi({ token });
    const objectKey = objectKeyFor(context, input.relativeKey);
    const file = new File([new Uint8Array(input.buffer)], objectKey.split('/').pop() || 'upload', {
      type: input.contentType,
    });
    const res = await utapi.uploadFiles(file);
    if (res.error || !res.data) {
      throw new Error(res.error?.message || 'UploadThing upload failed');
    }
    const fileKey = res.data.key;
    const ufsUrl = res.data.ufsUrl || res.data.url;
    return {
      objectKey: `uploadthing:${fileKey}`,
      publicUrl: ufsUrl || `${context.publicBaseUrl}/f/${fileKey}`,
    };
  },
  async remove(context, objectKeys) {
    const token = context.credentials.accessKeyId;
    const utapi = new UTApi({ token });
    const removed: string[] = [];
    const keys = objectKeys
      .filter(Boolean)
      .map((k) => {
        const sep = k.indexOf(':');
        return sep > 0 ? k.slice(sep + 1) : k;
      });
    if (keys.length === 0) return { removed };
    try {
      await utapi.deleteFiles(keys);
      removed.push(...objectKeys.filter(Boolean));
    } catch {
      // best-effort; keep records so admin can retry
    }
    return { removed };
  },
};

export const STORAGE_ADAPTERS: Record<string, StorageAdapter> = {
  s3: s3Adapter,
  supabase: supabaseAdapter,
  cloudinary: cloudinaryAdapter,
  uploadthing: uploadthingAdapter,
};

export function resolveStorageAdapter(adapterKey?: string | null): StorageAdapter {
  const adapter = adapterKey ? STORAGE_ADAPTERS[adapterKey] : undefined;
  if (!adapter) {
    throw new Error(
      `Unsupported storage adapter "${adapterKey ?? '(none)'}". Available adapters: ${Object.keys(
        STORAGE_ADAPTERS
      ).join(', ')}.`
    );
  }
  return adapter;
}

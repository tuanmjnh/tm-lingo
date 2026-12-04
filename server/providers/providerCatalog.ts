import { AI_PROVIDERS } from '@tuanmjnh/tm-ai-client';
import type {
  ProviderDefinitionView,
  ProviderFieldDefinition,
  ProviderKind,
} from '../../packages/contracts/types';
import { getMongoCollection } from '../db/mongo';

/**
 * Provider catalog: the tm-hub `provider_definitions` pattern ported to Mongo.
 * Built-in definitions live in code; admins can add their own (stored in the
 * `provider_definitions` collection) and the admin UI renders the connection
 * form from `fields[]` instead of hard-coded inputs.
 */

const COLLECTION = 'provider_definitions';

interface StoredProviderDefinitionDoc {
  key: string;
  kind: ProviderKind;
  name: string;
  adapter: string;
  description?: string;
  docsUrl?: string;
  fields: ProviderFieldDefinition[];
  defaultValues?: Record<string, string>;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

const memoryDefinitions: Map<string, StoredProviderDefinitionDoc> = new Map();

const SECRET_FIELD_KEYS = new Set(['accessKeyId', 'secretAccessKey', 'apiKey']);

export function isSecretProviderField(field: ProviderFieldDefinition): boolean {
  return Boolean(field.secret) || SECRET_FIELD_KEYS.has(field.key);
}

function s3Fields(endpointPlaceholder: string, regionDefault: string): ProviderFieldDefinition[] {
  return [
    {
      key: 'endpoint',
      label: 'Endpoint URL',
      type: 'url',
      required: true,
      placeholder: endpointPlaceholder,
    },
    {
      key: 'region',
      label: 'Region',
      type: 'text',
      defaultValue: regionDefault,
      placeholder: regionDefault,
    },
    {
      key: 'bucket',
      label: 'Bucket',
      type: 'text',
      required: true,
      placeholder: 'tm-lingo-media',
    },
    {
      key: 'publicBaseUrl',
      label: 'Public CDN URL',
      type: 'url',
      placeholder: 'https://media.tm-lingo.app',
      helpText:
        'Only for public buckets/CDNs. Leave empty for private buckets: media is then streamed through the app.',
    },
    {
      key: 'pathPrefix',
      label: 'Path Prefix',
      type: 'text',
      defaultValue: 'media',
      placeholder: 'media',
    },
    {
      key: 'accessKeyId',
      label: 'Access Key ID',
      type: 'text',
      required: true,
      secret: true,
    },
    {
      key: 'secretAccessKey',
      label: 'Secret Access Key',
      type: 'password',
      required: true,
      secret: true,
    },
  ];
}

function supabaseFields(): ProviderFieldDefinition[] {
  return [
    {
      key: 'projectUrl',
      label: 'Project URL',
      type: 'url',
      required: true,
      placeholder: 'https://<project-ref>.supabase.co',
      helpText:
        'Endpoint becomes <Project URL>/storage/v1/s3. Create S3 access keys in Supabase → Storage → S3 access keys.',
    },
    {
      key: 'region',
      label: 'Region',
      type: 'text',
      defaultValue: 'us-east-1',
      placeholder: 'us-east-1',
    },
    {
      key: 'bucket',
      label: 'Bucket',
      type: 'text',
      required: true,
      placeholder: 'media',
    },
    {
      key: 'publicBaseUrl',
      label: 'Public Base URL',
      type: 'url',
      placeholder: 'https://<project-ref>.supabase.co/storage/v1/object/public',
      helpText:
        'Only for public buckets. Leave empty for private buckets: media is then streamed through the app.',
    },
    {
      key: 'pathPrefix',
      label: 'Path Prefix',
      type: 'text',
      defaultValue: 'media',
      placeholder: 'media',
    },
    {
      key: 'accessKeyId',
      label: 'S3 Access Key ID',
      type: 'text',
      required: true,
      secret: true,
    },
    {
      key: 'secretAccessKey',
      label: 'S3 Secret Access Key',
      type: 'password',
      required: true,
      secret: true,
    },
  ];
}

function cloudinaryFields(): ProviderFieldDefinition[] {
  return [
    {
      key: 'cloudName',
      label: 'Cloud Name',
      type: 'text',
      required: true,
      placeholder: 'my-cloud-name',
      helpText: 'Cloudinary Dashboard → Product Environment → Cloud name.',
    },
    {
      key: 'pathPrefix',
      label: 'Path Prefix',
      type: 'text',
      defaultValue: 'media',
      placeholder: 'media',
      helpText: 'Becomes the folder (public_id prefix) of uploaded assets.',
    },
    {
      key: 'publicBaseUrl',
      label: 'Public Base URL',
      type: 'url',
      placeholder: 'https://res.cloudinary.com/<cloud-name>',
      helpText: 'Optional: Cloudinary returns a secure_url on every upload.',
    },
    {
      key: 'accessKeyId',
      label: 'API Key',
      type: 'text',
      required: true,
      secret: true,
    },
    {
      key: 'secretAccessKey',
      label: 'API Secret',
      type: 'password',
      required: true,
      secret: true,
    },
  ];
}

function uploadthingFields(): ProviderFieldDefinition[] {
  return [
    {
      key: 'uploadthingToken',
      label: 'UploadThing Token',
      type: 'password',
      required: true,
      secret: true,
      helpText:
        'Paste the UPLOADTHING_TOKEN from your UploadThing dashboard (Settings → API Keys).',
    },
    {
      key: 'pathPrefix',
      label: 'Path Prefix',
      type: 'text',
      defaultValue: 'media',
      placeholder: 'media',
    },
  ];
}

const BUILTIN_STORAGE_DEFINITIONS: ProviderDefinitionView[] = [
  {
    key: 'cloudflare_r2',
    kind: 'storage',
    name: 'Cloudflare R2',
    description: 'S3-compatible object storage with zero egress fees.',
    adapter: 's3',
    docsUrl: 'https://developers.cloudflare.com/r2/',
    fields: s3Fields('https://<account-id>.r2.cloudflarestorage.com', 'auto'),
    defaultValues: { region: 'auto', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'aws_s3',
    kind: 'storage',
    name: 'AWS S3',
    description: 'Amazon Simple Storage Service bucket.',
    adapter: 's3',
    docsUrl: 'https://docs.aws.amazon.com/s3/',
    fields: s3Fields('https://s3.<region>.amazonaws.com', 'us-east-1'),
    defaultValues: { region: 'us-east-1', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'supabase_storage',
    kind: 'storage',
    name: 'Supabase Storage',
    description:
      'Supabase Storage bucket over its S3-compatible endpoint, managed next to your Supabase project.',
    adapter: 'supabase',
    docsUrl: 'https://supabase.com/docs/guides/storage/s3/authentication',
    fields: supabaseFields(),
    defaultValues: { region: 'us-east-1', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'cloudinary',
    kind: 'storage',
    name: 'Cloudinary',
    description:
      'Media CDN + transformations for images, audio and raw documents (upload/destroy via Cloudinary API).',
    adapter: 'cloudinary',
    docsUrl: 'https://cloudinary.com/documentation/upload_images',
    fields: cloudinaryFields(),
    defaultValues: { pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 's3_compatible',
    kind: 'storage',
    name: 'S3 Compatible / MinIO',
    description: 'Any S3-compatible endpoint (MinIO, Wasabi, IDrive e2, Ceph…).',
    adapter: 's3',
    fields: s3Fields('https://minio.example.com', 'us-east-1'),
    defaultValues: { region: 'us-east-1', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'backblaze_b2',
    kind: 'storage',
    name: 'Backblaze B2',
    description:
      'S3-compatible cloud storage with a 10 GB always-free tier and no card required at signup.',
    adapter: 's3',
    docsUrl: 'https://www.backblaze.com/docs/cloud-storage-s3-compatible-api',
    fields: s3Fields('https://s3.<region>.backblazeb2.com', 'us-west-004'),
    defaultValues: { region: 'us-west-004', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'filebase',
    kind: 'storage',
    name: 'Filebase',
    description:
      'S3-compatible storage with a 5 GB free tier, free egress and no card required at signup.',
    adapter: 's3',
    docsUrl: 'https://docs.filebase.com/',
    fields: s3Fields('https://s3.filebase.com', 'us-east-1'),
    defaultValues: { region: 'us-east-1', endpoint: 'https://s3.filebase.com', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'storj',
    kind: 'storage',
    name: 'Storj',
    description:
      'Decentralized S3-compatible storage. No card required; free tier is a 25 GB / 30-day trial.',
    adapter: 's3',
    docsUrl: 'https://docs.storj.io/dcs/api-reference/s3-compatible-gateway',
    fields: s3Fields('https://gateway.storjshare.io', 'global'),
    defaultValues: { region: 'global', endpoint: 'https://gateway.storjshare.io', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'uploadthing',
    kind: 'storage',
    name: 'UploadThing',
    description:
      'UploadThing file storage (free plan, public files). Paste the UPLOADTHING_TOKEN from your dashboard.',
    adapter: 'uploadthing',
    docsUrl: 'https://docs.uploadthing.com/',
    fields: uploadthingFields(),
    defaultValues: { pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'digitalocean_spaces',
    kind: 'storage',
    name: 'DigitalOcean Spaces',
    description:
      'S3-compatible object storage with built-in global CDN and Singapore (sgp1) region.',
    adapter: 's3',
    docsUrl: 'https://docs.digitalocean.com/products/spaces/',
    fields: s3Fields('https://sgp1.digitaloceanspaces.com', 'sgp1'),
    defaultValues: {
      region: 'sgp1',
      endpoint: 'https://sgp1.digitaloceanspaces.com',
      pathPrefix: 'media',
    },
    builtIn: true,
  },
  {
    key: 'gcs_s3',
    kind: 'storage',
    name: 'Google Cloud Storage (S3 Interop)',
    description:
      'Google Cloud Storage bucket via HMAC S3 interoperability keys.',
    adapter: 's3',
    docsUrl: 'https://cloud.google.com/storage/docs/interoperability',
    fields: s3Fields('https://storage.googleapis.com', 'auto'),
    defaultValues: {
      region: 'auto',
      endpoint: 'https://storage.googleapis.com',
      pathPrefix: 'media',
    },
    builtIn: true,
  },
  {
    key: 'wasabi',
    kind: 'storage',
    name: 'Wasabi Hot Cloud Storage',
    description:
      'Predictable flat-rate S3-compatible storage with zero egress or API request fees.',
    adapter: 's3',
    docsUrl: 'https://docs.wasabi.com/',
    fields: s3Fields('https://s3.ap-southeast-1.wasabisys.com', 'ap-southeast-1'),
    defaultValues: {
      region: 'ap-southeast-1',
      endpoint: 'https://s3.ap-southeast-1.wasabisys.com',
      pathPrefix: 'media',
    },
    builtIn: true,
  },
  {
    key: 'tigris',
    kind: 'storage',
    name: 'Tigris Data (Global S3)',
    description:
      'Globally distributed S3-compatible object storage with 5 GB free tier and automatic edge caching.',
    adapter: 's3',
    docsUrl: 'https://www.tigrisdata.com/docs/',
    fields: s3Fields('https://fly.storage.tigris.dev', 'auto'),
    defaultValues: {
      region: 'auto',
      endpoint: 'https://fly.storage.tigris.dev',
      pathPrefix: 'media',
    },
    builtIn: true,
  },
  {
    key: 'oracle_oci',
    kind: 'storage',
    name: 'Oracle Cloud Object Storage (S3)',
    description:
      'OCI Object Storage S3 Compatibility API with 20 GB Always Free tier.',
    adapter: 's3',
    docsUrl:
      'https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/s3compatibleapi.htm',
    fields: s3Fields(
      'https://<namespace>.compat.objectstorage.ap-singapore-1.oraclecloud.com',
      'ap-singapore-1'
    ),
    defaultValues: { region: 'ap-singapore-1', pathPrefix: 'media' },
    builtIn: true,
  },
  {
    key: 'idrive_e2',
    kind: 'storage',
    name: 'IDrive e2',
    description:
      'High-speed S3-compatible object storage with Singapore edge endpoints and 10 GB free tier.',
    adapter: 's3',
    docsUrl: 'https://www.idrive.com/s3-storage-e2/faq',
    fields: s3Fields('https://<endpoint>.idrivee2.com', 'us-east-1'),
    defaultValues: { region: 'us-east-1', pathPrefix: 'media' },
    builtIn: true,
  },
];

function aiFields(defaultBaseUrl: string, keyless: boolean): ProviderFieldDefinition[] {
  return [
    {
      key: 'baseUrl',
      label: 'Base URL',
      type: 'url',
      defaultValue: defaultBaseUrl,
      placeholder: defaultBaseUrl || 'https://api.example.com/v1',
    },
    {
      key: 'apiKey',
      label: 'API Key',
      type: 'password',
      required: !keyless,
      secret: true,
      helpText: keyless ? 'Optional: this provider can run without a key.' : undefined,
    },
  ];
}

const EXTRA_AI_DEFINITIONS: ProviderDefinitionView[] = [
  {
    key: 'xai',
    kind: 'ai',
    name: 'xAI (Grok)',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://docs.x.ai/api',
    fields: aiFields('https://api.x.ai/v1', false),
    defaultValues: { baseUrl: 'https://api.x.ai/v1' },
    builtIn: true,
  },
  {
    key: 'perplexity',
    kind: 'ai',
    name: 'Perplexity AI',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://docs.perplexity.ai/',
    fields: aiFields('https://api.perplexity.ai', false),
    defaultValues: { baseUrl: 'https://api.perplexity.ai' },
    builtIn: true,
  },
  {
    key: 'fireworks',
    kind: 'ai',
    name: 'Fireworks AI',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://docs.fireworks.ai/',
    fields: aiFields('https://api.fireworks.ai/inference/v1', false),
    defaultValues: { baseUrl: 'https://api.fireworks.ai/inference/v1' },
    builtIn: true,
  },
  {
    key: 'sambanova',
    kind: 'ai',
    name: 'SambaNova Cloud',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://docs.sambanova.ai/',
    fields: aiFields('https://api.sambanova.ai/v1', false),
    defaultValues: { baseUrl: 'https://api.sambanova.ai/v1' },
    builtIn: true,
  },
  {
    key: 'dashscope',
    kind: 'ai',
    name: 'Alibaba Qwen (DashScope)',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://www.alibabacloud.com/help/en/model-studio/',
    fields: aiFields(
      'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
      false
    ),
    defaultValues: {
      baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    },
    builtIn: true,
  },
  {
    key: 'moonshot',
    kind: 'ai',
    name: 'Moonshot AI (Kimi)',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://platform.moonshot.ai/docs',
    fields: aiFields('https://api.moonshot.ai/v1', false),
    defaultValues: { baseUrl: 'https://api.moonshot.ai/v1' },
    builtIn: true,
  },
  {
    key: 'siliconflow',
    kind: 'ai',
    name: 'SiliconFlow',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://docs.siliconflow.com/',
    fields: aiFields('https://api.siliconflow.com/v1', false),
    defaultValues: { baseUrl: 'https://api.siliconflow.com/v1' },
    builtIn: true,
  },
  {
    key: 'lm_studio',
    kind: 'ai',
    name: 'LM Studio (Local)',
    description: 'openai-compatible',
    adapter: 'openai_compatible',
    docsUrl: 'https://lmstudio.ai/docs/developer/openai-compat',
    fields: aiFields('http://127.0.0.1:1234/v1', true),
    defaultValues: { baseUrl: 'http://127.0.0.1:1234/v1' },
    builtIn: true,
  },
];

const BUILTIN_AI_KEY_SET = new Set(AI_PROVIDERS.map((p) => p.key));

const BUILTIN_AI_DEFINITIONS: ProviderDefinitionView[] = [
  ...AI_PROVIDERS.map((provider) => {
    const isChromeLocal = provider.key === 'chrome_local';
    return {
      key: provider.key,
      kind: 'ai' as const,
      name: provider.name,
      description: isChromeLocal
        ? 'Runs locally in supported Chrome browsers (Gemini Nano + Translator, zero API key; managed per browser in Settings).'
        : provider.family,
      adapter: isChromeLocal
        ? 'chrome_local'
        : provider.key === 'google_ai' ||
            provider.key === 'google' ||
            provider.key === 'gemini'
          ? 'google_ai'
          : 'openai_compatible',
      docsUrl: provider.docsUrl ?? undefined,
      fields: isChromeLocal
        ? []
        : aiFields(provider.defaultBaseUrl ?? '', Boolean(provider.keyless)),
      defaultValues: {
        baseUrl: isChromeLocal ? 'chrome://ai' : (provider.defaultBaseUrl ?? ''),
      },
      builtIn: true,
    };
  }),
  ...EXTRA_AI_DEFINITIONS.filter((def) => !BUILTIN_AI_KEY_SET.has(def.key)),
];

const BUILTIN_DEFINITIONS: ProviderDefinitionView[] = [
  ...BUILTIN_STORAGE_DEFINITIONS,
  ...BUILTIN_AI_DEFINITIONS,
];

function builtinFor(kind: ProviderKind): ProviderDefinitionView[] {
  return BUILTIN_DEFINITIONS.filter((def) => def.kind === kind);
}

function toView(doc: StoredProviderDefinitionDoc): ProviderDefinitionView {
  return {
    key: doc.key,
    kind: doc.kind,
    name: doc.name,
    description: doc.description,
    adapter: doc.adapter,
    docsUrl: doc.docsUrl,
    fields: doc.fields,
    defaultValues: doc.defaultValues ?? {},
    builtIn: false,
    archivedAt: doc.archivedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function listStoredDocs(): Promise<StoredProviderDefinitionDoc[]> {
  const col = await getMongoCollection<StoredProviderDefinitionDoc>(COLLECTION);
  if (col) {
    return col.find({}, { projection: { _id: 0 } }).sort({ kind: 1, key: 1 }).toArray();
  }
  return Array.from(memoryDefinitions.values()).sort((a, b) =>
    `${a.kind}:${a.key}`.localeCompare(`${b.kind}:${b.key}`)
  );
}

export async function listProviderDefinitions(options?: {
  kind?: ProviderKind;
  includeArchived?: boolean;
}): Promise<ProviderDefinitionView[]> {
  const kind = options?.kind;
  const includeArchived = Boolean(options?.includeArchived);
  const stored = (await listStoredDocs())
    .filter((doc) => (kind ? doc.kind === kind : true))
    .filter((doc) => includeArchived || !doc.archivedAt)
    .map(toView);
  const builtIn = kind ? builtinFor(kind) : BUILTIN_DEFINITIONS;
  return [...builtIn, ...stored];
}

export async function getProviderDefinition(
  kind: ProviderKind,
  key: string
): Promise<ProviderDefinitionView | null> {
  const normalized = key.trim();
  const builtIn = builtinFor(kind).find((def) => def.key === normalized);
  if (builtIn) return builtIn;
  const stored = (await listStoredDocs()).find(
    (doc) => doc.kind === kind && doc.key === normalized && !doc.archivedAt
  );
  return stored ? toView(stored) : null;
}

function defaultFieldsForAdapter(adapter: string, defaults: Record<string, string>) {
  if (adapter === 'supabase') return supabaseFields();
  if (adapter === 'cloudinary') return cloudinaryFields();
  if (adapter === 'uploadthing') return uploadthingFields();
  if (adapter === 'openai_compatible' || adapter === 'google_ai') {
    return aiFields(defaults.baseUrl ?? '', false);
  }
  return s3Fields(defaults.endpoint ?? '', defaults.region ?? 'us-east-1');
}

export async function upsertProviderDefinition(input: {
  key: string;
  kind: ProviderKind;
  name: string;
  adapter: string;
  description?: string;
  docsUrl?: string;
  fields?: ProviderFieldDefinition[];
  defaultValues?: Record<string, string>;
}): Promise<ProviderDefinitionView> {
  const key = input.key.trim().toLowerCase();
  if (!/^[a-z0-9_]{2,40}$/.test(key)) {
    throw new Error('Provider key must be 2-40 lowercase letters, digits or underscores.');
  }
  if (BUILTIN_DEFINITIONS.some((def) => def.kind === input.kind && def.key === key)) {
    throw new Error(`"${key}" is a built-in provider and cannot be overridden.`);
  }

  const col = await getMongoCollection<StoredProviderDefinitionDoc>(COLLECTION);
  const existing = (await listStoredDocs()).find(
    (doc) => doc.kind === input.kind && doc.key === key
  );
  const defaultValues = input.defaultValues ?? existing?.defaultValues ?? {};
  const fields =
    input.fields && input.fields.length > 0
      ? input.fields
      : existing?.fields.length
        ? existing.fields
        : defaultFieldsForAdapter(input.adapter, defaultValues);

  const now = new Date().toISOString();
  const doc: StoredProviderDefinitionDoc = {
    key,
    kind: input.kind,
    name: input.name.trim() || key,
    adapter: input.adapter,
    description: input.description?.trim() || existing?.description,
    docsUrl: input.docsUrl?.trim() || existing?.docsUrl,
    fields,
    defaultValues,
    archivedAt: existing?.archivedAt ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  memoryDefinitions.set(`${doc.kind}:${doc.key}`, doc);
  if (col) {
    await col.updateOne(
      { kind: doc.kind, key: doc.key },
      { $set: doc },
      { upsert: true }
    );
  }
  return toView(doc);
}

export async function deleteProviderDefinition(
  kind: ProviderKind,
  key: string,
  mode: 'soft' | 'hard' = 'soft'
): Promise<{ ok: boolean; mode: 'soft' | 'hard' }> {
  if (BUILTIN_DEFINITIONS.some((def) => def.kind === kind && def.key === key)) {
    throw new Error('Built-in providers cannot be deleted.');
  }

  const col = await getMongoCollection<StoredProviderDefinitionDoc>(COLLECTION);
  const mapKey = `${kind}:${key}`;
  const existing = (await listStoredDocs()).find(
    (doc) => doc.kind === kind && doc.key === key
  );
  if (!existing) return { ok: false, mode };

  if (kind === 'storage') {
    const connections = await getMongoCollection<{ connectionId: string }>(
      'storage_connections'
    );
    const inUse = connections
      ? await connections.countDocuments({ provider: key })
      : 0;
    if (inUse > 0) {
      throw new Error(
        `Provider "${key}" is still used by ${inUse} connection(s). Archive or delete them first.`
      );
    }
  }

  if (mode === 'hard') {
    const localDeleted = memoryDefinitions.delete(mapKey);
    if (col) {
      const res = await col.deleteOne({ kind, key });
      return { ok: res.deletedCount > 0 || localDeleted, mode };
    }
    return { ok: localDeleted, mode };
  }

  const now = new Date().toISOString();
  memoryDefinitions.set(mapKey, { ...existing, archivedAt: now, updatedAt: now });
  if (col) {
    await col.updateOne({ kind, key }, { $set: { archivedAt: now, updatedAt: now } });
  }
  return { ok: true, mode };
}

/** Non-secret field values only; used for editing and for the public view. */
export function pickPublicSettings(
  fields: ProviderFieldDefinition[],
  values: Record<string, string>
): Record<string, string> {
  const settings: Record<string, string> = {};
  for (const field of fields) {
    if (isSecretProviderField(field)) continue;
    const value = values[field.key]?.trim();
    if (value) settings[field.key] = value;
  }
  return settings;
}

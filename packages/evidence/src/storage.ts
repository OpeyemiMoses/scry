import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { createLogger, loadEnv, optionalEnv } from '@scry/shared';

const log = createLogger('evidence-storage');

export class EvidenceObjectStorage {
  private client: S3Client | null = null;
  private bucket: string;

  constructor() {
    loadEnv();
    const endpoint = optionalEnv('OBJECT_STORAGE_ENDPOINT');
    const accessKeyId = optionalEnv('OBJECT_STORAGE_ACCESS_KEY');
    const secretAccessKey = optionalEnv('OBJECT_STORAGE_SECRET_KEY');
    this.bucket = optionalEnv('OBJECT_STORAGE_BUCKET', 'scry-evidence');
    const region = optionalEnv('OBJECT_STORAGE_REGION', 'auto');

    if (endpoint && accessKeyId && secretAccessKey) {
      this.client = new S3Client({
        endpoint,
        region,
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
      });
    }
  }

  public isConfigured(): boolean {
    return this.client !== null;
  }

  public getBucketName(): string {
    return this.bucket;
  }

  public async putCanonicalSnapshot(key: string, canonicalJson: string, sha256Hex: string): Promise<{ bucket: string; key: string } | null> {
    if (!this.client) return null;
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: Buffer.from(canonicalJson, 'utf8'),
          ContentType: 'application/json; charset=utf-8',
          Metadata: {
            'scry-sha256': sha256Hex,
            'scry-schema-version': '1.0.0',
          },
        })
      );
      return { bucket: this.bucket, key };
    } catch (err) {
      log.warn({ err: (err as Error).message, key }, 'Failed to upload evidence snapshot to S3 bucket; Postgres canonical copy preserved');
      return null;
    }
  }

  public async getCanonicalSnapshot(key: string): Promise<string | null> {
    if (!this.client) return null;
    try {
      const resp = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        })
      );
      if (!resp.Body) return null;
      return await resp.Body.transformToString('utf8');
    } catch (err) {
      log.warn({ err: (err as Error).message, key }, 'Failed to fetch evidence snapshot from S3 bucket');
      return null;
    }
  }
}

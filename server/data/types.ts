export const PROVIDERS = ['chatgpt', 'claude', 'gemini', 'grok', 'perplexity', 'google-ai-overviews', 'deepseek', 'doubao'] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface CaptureRequest {
  provider: Provider;
  query: string;
  locale?: string;
  country?: string;
  metadata?: Record<string, string>;
}

export interface BrandCollectionRequest {
  kind: 'brand-collection';
  brandId: string;
  providers: Provider[];
  promptIds?: string[];
  schedule?: {
    id: string;
    memberId: string;
    promptScope: 'tracked' | 'all';
  };
}

type LegacyCollectionRequest = Omit<BrandCollectionRequest, 'kind' | 'brandId'> & {
  kind: 'project-collection';
  projectId: string;
};

export type CollectionRequest = BrandCollectionRequest | LegacyCollectionRequest;
export type QueueRequest = CaptureRequest | CollectionRequest;

export function collectionBrandId(request: CollectionRequest): string {
  return request.kind === 'brand-collection' ? request.brandId : request.projectId;
}

export interface CaptureResult {
  provider: Provider;
  query: string;
  answer: string;
  citations: Array<{ title?: string; url: string }>;
  raw?: unknown;
  capturedAt: string;
  mock: boolean;
}

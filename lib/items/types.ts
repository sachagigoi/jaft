export type Source = 'youtube' | 'spotify' | 'reddit' | 'soundcloud' | 'instagram' | 'web';
export type Origin = 'sync' | 'extension' | 'shortcut';
export type MediaType = 'video' | 'music' | 'post' | 'article' | 'other';
export type ClassificationStatus = 'pending' | 'done' | 'failed';

export type PageMeta = { title?: string; description?: string; image?: string; author?: string };

export type Item = {
  id: string;
  ownerId: string;
  source: Source;
  url: string;
  normalizedUrl: string;
  platformId?: string;
  title?: string;
  description?: string;
  thumbnail?: string;
  author?: string;
  mediaType: MediaType;
  sharedText?: string;
  tags: string[];
  capturedAt: string;
  captureOrigin: Origin;
  lastViewedAt?: string;
  classificationStatus: ClassificationStatus;
  classificationAttempts: number;
  /** Chemin « Parent › Enfant » de la catégorie principale, une fois classé. */
  categoryPath?: [string, string];
};

export type NewItem = Omit<Item, 'id' | 'tags' | 'classificationStatus' | 'classificationAttempts' | 'mediaType'> &
  Partial<Pick<Item, 'mediaType' | 'tags'>>;

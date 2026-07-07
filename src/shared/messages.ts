export type MessageType =
  | { type: 'open-editor' }
  | { type: 'publish-start'; payload: PublishPayload }
  | { type: 'mp-ready' }
  | { type: 'fill-article'; payload: PublishPayload }
  | { type: 'publish-status'; payload: PublishStatus }

export interface PublishPayload {
  title: string
  author: string
  digest: string
  html: string
  /** First article image as a dataURL, used to set the cover. Optional. */
  coverDataUrl?: string
}

export type PublishStage =
  | 'navigating'
  | 'waiting-editor'
  | 'filling-title'
  | 'filling-body'
  | 'filling-meta'
  | 'uploading-cover'
  | 'ready-to-publish'
  | 'error'

export interface PublishStatus {
  stage: PublishStage
  message?: string
}

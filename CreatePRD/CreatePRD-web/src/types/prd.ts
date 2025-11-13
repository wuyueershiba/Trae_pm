export type PRDFeatureStep = {
  text: string
}

export type PRDFeature = {
  name: string
  description: string
  prerequisites: string
  steps: PRDFeatureStep[]
  ioInput: string
  ioOutput: string
}

export type PRDDialog = {
  dialogTitle: string
  imageUrl?: string
  isSplash: boolean
  startTime?: string
  endTime?: string
  jumpUrl?: string
  status?: 'unpublished' | 'published'
  createdAt?: string
}

export type TrackingEvent = {
  eventName: string
  trigger: string
  payloadSchema?: string
  reportingRule?: string
}

export type NFR = {
  performance?: string
  compatibility?: string
  security?: string
  usability?: string
  extensibility?: string
  stability?: string
}

export type VersionHistoryEntry = {
  version: string
  author: string
  date: string
  description: string
}

export type RevisionRecord = {
  version: string
  date: string
  editor: string
  content: string
  reason: string
}

export type PRDHeadingBlock = {
  description: string
  prerequisites: string
  steps: PRDFeatureStep[]
  ioInput: string
  ioOutput: string
}

export type PRDSectionLevel3 = {
  title: string
  block: PRDHeadingBlock
}

export type PRDSectionLevel2 = {
  title: string
  children: PRDSectionLevel3[]
}

export type PRDSectionLevel1 = {
  title: string
  children: PRDSectionLevel2[]
}

export type PRDDocument = {
  title: string
  version: string
  projectName: string
  authors: string[]
  status?: string
  date?: string
  background: string
  goals: string
  scope?: string
  terminology?: string[]
  versionHistory?: VersionHistoryEntry[]
  revisions?: RevisionRecord[]
  sections?: PRDSectionLevel1[]
  features: PRDFeature[]
  dialogs: PRDDialog[]
  trackingEvents: TrackingEvent[]
  nfr: NFR
}

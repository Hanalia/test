export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface MapSource {
  uri: string;
  title: string;
}

export interface GroundingChunk {
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
      reviewSnippets?: {
        content?: string;
        author?: string;
      }[];
    }[];
  };
}

export interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
  searchEntryPoint?: {
    renderedContent?: string;
  };
}

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
  description: string;
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  groundingMetadata?: GroundingMetadata;
  places?: Place[];
  timestamp: number;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
}
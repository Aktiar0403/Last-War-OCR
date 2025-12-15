export interface PlayerData {
  rank: number;
  alliance: string;
  name: string;
  server: string;
  power: number;
}

export type ExtractedPlayerData = Omit<PlayerData, 'server'>;

export interface ProcessingStatus {
  fileName: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
}

export interface ExtractedResult {
  fileName: string;
  data: PlayerData[];
}
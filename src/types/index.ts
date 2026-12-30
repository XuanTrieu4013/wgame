export type UserRole = "player" | "admin";

export interface User {
  id: string;
  email: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  avatarColor?: string;
  role: UserRole;
  createdAt: string;
}

export type GameStatus = "draft" | "published" | "hidden";
export type AspectRatio = "16:9" | "9:16" | "4:3" | "1:1";

export interface Game {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  controlsGuide: string;
  category: string;
  tags: string[];
  thumbnailUrl: string;
  /** Base folder path in storage, e.g. "games/my-game/1.0.0" */
  storageBasePath: string;
  /** Entry HTML file inside storageBasePath, default "index.html" */
  entryFile: string;
  version: string;
  aspectRatio: AspectRatio;
  status: GameStatus;
  playCount: number;
  favoriteCount?: number;
  totalPlayTimeSeconds?: number;
  avgRating: number;
  reviewCount: number;
  maxScoreLimit?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  gameId: string;
  userId: string;
  username: string;
  rating: number;
  comment: string;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  gameId: string;
  userId: string;
  username: string;
  score: number;
  createdAt: string;
  rank?: number;
}

export interface CloudSave {
  userId: string;
  gameId: string;
  saveData: Record<string, unknown>;
  version: number;
  updatedAt: string;
}

export interface PlayHistoryItem {
  userId: string;
  gameId: string;
  playCount: number;
  playTimeSeconds: number;
  lastPlayedAt: string;
}

export type RewardType = "in_game_item" | "avatar_badge" | "giftcode";

export interface RewardItem {
  id: string;
  /** Unique machine code passed into Unity WebGL, e.g. "skin_golden_ship" */
  code: string;
  title: string;
  description: string;
  type: RewardType;
  pointsCost: number;
  minLevel: number;
  iconEmoji: string;
  /** "all" for cross-game items or specific game slug */
  gameScope: string;
  stock: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  gameId?: string;
  createdAt: string;
}

export interface UserInventoryItem {
  id: string;
  userId: string;
  rewardId: string;
  code: string;
  title: string;
  type: RewardType;
  iconEmoji: string;
  quantity: number;
  claimedCode?: string;
  acquiredAt: string;
}

export const GAME_CATEGORIES = [
  "Action",
  "Adventure",
  "Puzzle",
  "Arcade",
  "Strategy",
  "Racing",
  "RPG",
  "Casual",
  "Shooter",
  "Platformer",
] as const;

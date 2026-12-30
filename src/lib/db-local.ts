import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type {
  CloudSave,
  Game,
  GameStatus,
  LeaderboardEntry,
  PlayHistoryItem,
  Review,
  RewardItem,
  RewardType,
  User,
  UserInventoryItem,
  WalletTransaction,
} from "@/types";

interface StoredUser extends User {
  passwordHash: string;
}

interface FavoriteRecord {
  userId: string;
  gameId: string;
  createdAt: string;
}

interface DevDatabase {
  users: StoredUser[];
  games: Game[];
  favorites: FavoriteRecord[];
  playHistory: PlayHistoryItem[];
  reviews: Review[];
  leaderboard: LeaderboardEntry[];
  cloudSaves: CloudSave[];
  rewards: RewardItem[];
  walletTransactions: WalletTransaction[];
  inventory: UserInventoryItem[];
}

const DB_PATH = path.join(process.cwd(), "data", "dev-db.json");
const DEMO_GAME_STORAGE_PATH = "games/neon-dodge-demo/1.0.0";

// Simple sequential write lock to prevent concurrent JSON corruption
let writeQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

async function seedDemoGameFiles(): Promise<void> {
  const destDir = path.join(
    process.cwd(),
    "data",
    "storage",
    ...DEMO_GAME_STORAGE_PATH.split("/")
  );
  const destFile = path.join(destDir, "index.html");
  try {
    await fs.access(destFile);
    return;
  } catch {
    // Copy from public/demo-game/index.html if it exists
    const srcFile = path.join(process.cwd(), "public", "demo-game", "index.html");
    try {
      const content = await fs.readFile(srcFile);
      await fs.mkdir(destDir, { recursive: true });
      await fs.writeFile(destFile, content);
    } catch {
      // Demo template not yet written; safe to ignore
    }
  }
}

function defaultSeedRewards(now: string): RewardItem[] {
  return [
    {
      id: "40000000-0000-0000-0000-000000000001",
      code: "skin_golden_ship",
      title: "Skin Tàu Hoàng Kim (All Games)",
      description:
        "Mở khóa skin màu vàng ánh kim trong Neon Dodge và mọi game Unity có tích hợp WGAME SDK.",
      type: "in_game_item",
      pointsCost: 100,
      minLevel: 1,
      iconEmoji: "🚀",
      gameScope: "all",
      stock: null,
      isActive: true,
      createdAt: now,
    },
    {
      id: "40000000-0000-0000-0000-000000000002",
      code: "boost_double_score",
      title: "Vé x2 Điểm Khởi Đầu",
      description:
        "Vật phẩm tiêu hao dùng trong game để nhân đôi điểm thưởng ở ván tiếp theo.",
      type: "in_game_item",
      pointsCost: 60,
      minLevel: 1,
      iconEmoji: "⚡",
      gameScope: "all",
      stock: null,
      isActive: true,
      createdAt: now,
    },
    {
      id: "40000000-0000-0000-0000-000000000003",
      code: "badge_arcade_legend",
      title: "Danh hiệu Chiến Thần Arcade",
      description:
        "Danh hiệu đặc quyền mở khóa từ cấp LV.2, hiển thị trên hồ sơ cá nhân của bạn.",
      type: "avatar_badge",
      pointsCost: 150,
      minLevel: 2,
      iconEmoji: "👑",
      gameScope: "all",
      stock: null,
      isActive: true,
      createdAt: now,
    },
    {
      id: "40000000-0000-0000-0000-000000000004",
      code: "giftcode_vip_starter",
      title: "Giftcode VIP Starter Pack",
      description:
        "Tự động cấp 1 mã quà tặng duy nhất (WGAME-XXXX-XXXX) để dùng trong sự kiện hoặc đổi quà.",
      type: "giftcode",
      pointsCost: 200,
      minLevel: 1,
      iconEmoji: "🎁",
      gameScope: "all",
      stock: 50,
      isActive: true,
      createdAt: now,
    },
  ];
}

async function createInitialDb(): Promise<DevDatabase> {
  const now = new Date().toISOString();
  const adminId = "00000000-0000-0000-0000-000000000001";
  const playerId = "00000000-0000-0000-0000-000000000002";
  const demoGameId = "10000000-0000-0000-0000-000000000001";

  const adminHash = await bcrypt.hash("admin123", 10);
  const playerHash = await bcrypt.hash("player123", 10);

  await seedDemoGameFiles();

  return {
    users: [
      {
        id: adminId,
        email: "admin@wgame.local",
        username: "Admin",
        role: "admin",
        passwordHash: adminHash,
        createdAt: now,
      },
      {
        id: playerId,
        email: "player@wgame.local",
        username: "GamerOne",
        role: "player",
        passwordHash: playerHash,
        createdAt: now,
      },
    ],
    games: [
      {
        id: demoGameId,
        slug: "neon-dodge-demo",
        title: "Neon Dodge (Demo Bridge SDK)",
        shortDescription:
          "Game mini demo tích hợp sẵn Leaderboard & Cloud Save để bạn kiểm thử ngay trước khi đăng bản build Unity WebGL.",
        description:
          "Tránh các thiên thạch neon và ăn năng lượng để tăng điểm. Game này sử dụng đúng giao thức postMessage giống WebGLBridge.jslib dành cho Unity, giúp bạn kiểm thử ngay chế độ Khách vãng lai, Lưu Cloud Save và Bảng xếp hạng.",
        controlsGuide:
          "Dùng phím mũi tên Trái/Phải hoặc A/D (hoặc di chuột) để di chuyển tàu. Bấm Space để bắt đầu lại.",
        category: "Arcade",
        tags: ["demo", "webgl-bridge", "arcade", "leaderboard"],
        thumbnailUrl: "/demo-thumb.svg",
        storageBasePath: DEMO_GAME_STORAGE_PATH,
        entryFile: "index.html",
        version: "1.0.0",
        aspectRatio: "16:9",
        status: "published",
        playCount: 12,
        avgRating: 5,
        reviewCount: 1,
        maxScoreLimit: 1000000,
        createdAt: now,
        updatedAt: now,
      },
    ],
    favorites: [],
    playHistory: [],
    reviews: [
      {
        id: "20000000-0000-0000-0000-000000000001",
        gameId: demoGameId,
        userId: playerId,
        username: "GamerOne",
        rating: 5,
        comment: "Game demo chạy mượt, lưu Cloud Save và gửi điểm lên bảng xếp hạng ngon lành!",
        isHidden: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    leaderboard: [
      {
        id: "30000000-0000-0000-0000-000000000001",
        gameId: demoGameId,
        userId: playerId,
        username: "GamerOne",
        score: 420,
        createdAt: now,
      },
    ],
    cloudSaves: [],
    rewards: defaultSeedRewards(now),
    walletTransactions: [
      {
        id: "50000000-0000-0000-0000-000000000001",
        userId: adminId,
        amount: 500,
        reason: "Thưởng khởi tạo tài khoản Admin",
        createdAt: now,
      },
      {
        id: "50000000-0000-0000-0000-000000000002",
        userId: playerId,
        amount: 250,
        reason: "Quà chào mừng thành viên mới",
        createdAt: now,
      },
    ],
    inventory: [],
  };
}

async function readDb(): Promise<DevDatabase> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DevDatabase>;
    await seedDemoGameFiles();

    // Auto-migrate older local dev-db.json files seamlessly
    let migrated = false;
    const now = new Date().toISOString();
    if (!Array.isArray(parsed.rewards)) {
      parsed.rewards = defaultSeedRewards(now);
      migrated = true;
    }
    if (!Array.isArray(parsed.walletTransactions)) {
      parsed.walletTransactions = (parsed.users ?? []).map((u) => ({
        id: crypto.randomUUID(),
        userId: u.id,
        amount: u.role === "admin" ? 500 : 250,
        reason: "Quà chào mừng hệ thống W-Points",
        createdAt: now,
      }));
      migrated = true;
    }
    if (!Array.isArray(parsed.inventory)) {
      parsed.inventory = [];
      migrated = true;
    }

    const fullDb = parsed as DevDatabase;
    if (migrated) {
      await writeDb(fullDb);
    }
    return fullDb;
  } catch {
    const initial = await createInitialDb();
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

async function writeDb(db: DevDatabase): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tmpPath, DB_PATH);
}

function stripPassword(u: StoredUser): User {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

// ============================================================
// Users & Auth
// ============================================================

export async function findUserById(id: string): Promise<User | null> {
  const db = await readDb();
  const found = db.users.find((u) => u.id === id);
  return found ? stripPassword(found) : null;
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<User | null> {
  const db = await readDb();
  const normalized = email.trim().toLowerCase();
  const found = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!found) return null;
  const ok = await bcrypt.compare(password, found.passwordHash);
  return ok ? stripPassword(found) : null;
}

export async function registerUser(
  email: string,
  username: string,
  password: string
): Promise<{ user?: User; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { error: "Email không hợp lệ." };
    }
    if (cleanUsername.length < 3 || cleanUsername.length > 24) {
      return { error: "Tên hiển thị phải từ 3 đến 24 ký tự." };
    }
    if (password.length < 6) {
      return { error: "Mật khẩu phải có ít nhất 6 ký tự." };
    }
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { error: "Email này đã được đăng ký." };
    }
    if (db.users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return { error: "Tên hiển thị này đã có người dùng." };
    }

    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      username: cleanUsername,
      role: "player",
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.walletTransactions.push({
      id: crypto.randomUUID(),
      userId: newUser.id,
      amount: 150,
      reason: "Quà chào mừng thành viên mới",
      createdAt: new Date().toISOString(),
    });
    await writeDb(db);
    return { user: stripPassword(newUser) };
  });
}

// ============================================================
// Games
// ============================================================

export async function listGames(options?: {
  includeAllStatuses?: boolean;
  category?: string;
  search?: string;
  sort?: "newest" | "popular" | "favorites" | "playtime" | "rating";
}): Promise<Game[]> {
  const db = await readDb();

  const favCountMap = new Map<string, number>();
  for (const f of db.favorites) {
    favCountMap.set(f.gameId, (favCountMap.get(f.gameId) ?? 0) + 1);
  }
  const playTimeMap = new Map<string, number>();
  for (const h of db.playHistory) {
    playTimeMap.set(
      h.gameId,
      (playTimeMap.get(h.gameId) ?? 0) + (h.playTimeSeconds || 0)
    );
  }

  let list: Game[] = db.games.map((g) => ({
    ...g,
    favoriteCount: favCountMap.get(g.id) ?? 0,
    totalPlayTimeSeconds: playTimeMap.get(g.id) ?? 0,
  }));

  if (!options?.includeAllStatuses) {
    list = list.filter((g) => g.status === "published");
  }
  if (options?.category && options.category !== "All") {
    list = list.filter(
      (g) => g.category.toLowerCase() === options.category!.toLowerCase()
    );
  }
  if (options?.search?.trim()) {
    const q = options.search.trim().toLowerCase();
    list = list.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.shortDescription.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (options?.sort) {
    case "popular":
      list.sort((a, b) => b.playCount - a.playCount);
      break;
    case "favorites":
      list.sort(
        (a, b) =>
          (b.favoriteCount ?? 0) - (a.favoriteCount ?? 0) ||
          b.playCount - a.playCount
      );
      break;
    case "playtime":
      list.sort(
        (a, b) =>
          (b.totalPlayTimeSeconds ?? 0) - (a.totalPlayTimeSeconds ?? 0) ||
          b.playCount - a.playCount
      );
      break;
    case "rating":
      list.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
      break;
    default:
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  return list;
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  const db = await readDb();
  return db.games.find((g) => g.slug === slug) ?? null;
}

export async function getGameById(id: string): Promise<Game | null> {
  const db = await readDb();
  return db.games.find((g) => g.id === id) ?? null;
}

export async function createGame(
  input: Omit<
    Game,
    "id" | "playCount" | "avgRating" | "reviewCount" | "createdAt" | "updatedAt"
  >
): Promise<{ game?: Game; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const slug = input.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slug) return { error: "Slug game không hợp lệ." };
    if (db.games.some((g) => g.slug === slug)) {
      return { error: `Slug "${slug}" đã tồn tại.` };
    }

    const now = new Date().toISOString();
    const game: Game = {
      ...input,
      id: crypto.randomUUID(),
      slug,
      playCount: 0,
      avgRating: 0,
      reviewCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    db.games.push(game);
    await writeDb(db);
    return { game };
  });
}

export async function updateGame(
  id: string,
  patch: Partial<
    Omit<Game, "id" | "playCount" | "avgRating" | "reviewCount" | "createdAt">
  >
): Promise<{ game?: Game; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const idx = db.games.findIndex((g) => g.id === id);
    if (idx === -1) return { error: "Không tìm thấy game." };

    if (patch.slug && patch.slug !== db.games[idx].slug) {
      if (db.games.some((g) => g.slug === patch.slug && g.id !== id)) {
        return { error: "Slug đã tồn tại." };
      }
    }

    db.games[idx] = {
      ...db.games[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await writeDb(db);
    return { game: db.games[idx] };
  });
}

export async function deleteGame(id: string): Promise<boolean> {
  return enqueue(async () => {
    const db = await readDb();
    const before = db.games.length;
    db.games = db.games.filter((g) => g.id !== id);
    if (db.games.length === before) return false;
    db.favorites = db.favorites.filter((f) => f.gameId !== id);
    db.playHistory = db.playHistory.filter((h) => h.gameId !== id);
    db.reviews = db.reviews.filter((r) => r.gameId !== id);
    db.leaderboard = db.leaderboard.filter((l) => l.gameId !== id);
    db.cloudSaves = db.cloudSaves.filter((c) => c.gameId !== id);
    await writeDb(db);
    return true;
  });
}

export async function recordGamePlay(gameId: string, userId?: string): Promise<void> {
  return enqueue(async () => {
    const db = await readDb();
    const game = db.games.find((g) => g.id === gameId);
    if (!game) return;
    game.playCount += 1;

    if (userId) {
      const now = new Date().toISOString();
      const existing = db.playHistory.find(
        (h) => h.userId === userId && h.gameId === gameId
      );
      if (existing) {
        existing.playCount += 1;
        existing.lastPlayedAt = now;
      } else {
        db.playHistory.push({
          userId,
          gameId,
          playCount: 1,
          playTimeSeconds: 0,
          lastPlayedAt: now,
        });
      }
    }
    await writeDb(db);
  });
}

// ============================================================
// Favorites & Play History
// ============================================================

export async function isGameFavorited(userId: string, gameId: string): Promise<boolean> {
  const db = await readDb();
  return db.favorites.some((f) => f.userId === userId && f.gameId === gameId);
}

export async function toggleFavorite(
  userId: string,
  gameId: string
): Promise<{ favorited: boolean }> {
  return enqueue(async () => {
    const db = await readDb();
    const idx = db.favorites.findIndex(
      (f) => f.userId === userId && f.gameId === gameId
    );
    if (idx >= 0) {
      db.favorites.splice(idx, 1);
      await writeDb(db);
      return { favorited: false };
    }
    db.favorites.push({
      userId,
      gameId,
      createdAt: new Date().toISOString(),
    });
    await writeDb(db);
    return { favorited: true };
  });
}

export async function addPlayTime(
  userId: string,
  gameId: string,
  deltaSeconds: number
): Promise<{ playTimeSeconds: number }> {
  const clamped = Math.max(0, Math.min(300, Math.floor(deltaSeconds)));
  if (clamped === 0) return { playTimeSeconds: 0 };

  return enqueue(async () => {
    const db = await readDb();
    const now = new Date().toISOString();
    const existing = db.playHistory.find(
      (h) => h.userId === userId && h.gameId === gameId
    );
    if (existing) {
      existing.playTimeSeconds = (existing.playTimeSeconds || 0) + clamped;
      existing.lastPlayedAt = now;
      await writeDb(db);
      return { playTimeSeconds: existing.playTimeSeconds };
    }
    db.playHistory.push({
      userId,
      gameId,
      playCount: 1,
      playTimeSeconds: clamped,
      lastPlayedAt: now,
    });
    await writeDb(db);
    return { playTimeSeconds: clamped };
  });
}

function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > 1000) return false;
  return (
    url.startsWith("/") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
}

export async function updateUserProfile(
  userId: string,
  patch: {
    username?: string;
    bio?: string;
    avatarColor?: string;
    avatarUrl?: string;
    bannerUrl?: string;
  }
): Promise<{ user?: User; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Không tìm thấy tài khoản." };

    if (patch.username !== undefined) {
      const clean = patch.username.trim();
      if (clean.length < 3 || clean.length > 24) {
        return { error: "Tên hiển thị phải từ 3 đến 24 ký tự." };
      }
      if (
        db.users.some(
          (u) => u.id !== userId && u.username.toLowerCase() === clean.toLowerCase()
        )
      ) {
        return { error: "Tên hiển thị này đã có người dùng." };
      }
      user.username = clean;
      // Keep username in sync across reviews & leaderboard
      for (const r of db.reviews) {
        if (r.userId === userId) r.username = clean;
      }
      for (const l of db.leaderboard) {
        if (l.userId === userId) l.username = clean;
      }
    }

    if (patch.bio !== undefined) {
      user.bio = patch.bio.trim().slice(0, 240);
    }
    if (patch.avatarColor !== undefined && /^#[0-9a-fA-F]{6}$/.test(patch.avatarColor)) {
      user.avatarColor = patch.avatarColor;
    }
    if (patch.avatarUrl !== undefined) {
      const clean = patch.avatarUrl.trim();
      if (!isSafeMediaUrl(clean)) {
        return { error: "Đường dẫn ảnh đại diện không hợp lệ." };
      }
      user.avatarUrl = clean || undefined;
    }
    if (patch.bannerUrl !== undefined) {
      const clean = patch.bannerUrl.trim();
      if (!isSafeMediaUrl(clean)) {
        return { error: "Đường dẫn ảnh nền không hợp lệ." };
      }
      user.bannerUrl = clean || undefined;
    }

    await writeDb(db);
    return { user: stripPassword(user) };
  });
}

export async function deleteCloudSave(
  userId: string,
  gameId: string
): Promise<boolean> {
  return enqueue(async () => {
    const db = await readDb();
    const before = db.cloudSaves.length;
    db.cloudSaves = db.cloudSaves.filter(
      (c) => !(c.userId === userId && c.gameId === gameId)
    );
    if (db.cloudSaves.length === before) return false;
    await writeDb(db);
    return true;
  });
}

export async function getUserProfileData(userId: string): Promise<{
  stats: {
    totalPlayTimeSeconds: number;
    totalPlays: number;
    gamesPlayedCount: number;
    favoritesCount: number;
    cloudSavesCount: number;
    bestScoresCount: number;
    level: number;
    xpCurrent: number;
    xpNext: number;
  };
  favorites: Game[];
  history: Array<{
    game: Game;
    playCount: number;
    playTimeSeconds: number;
    lastPlayedAt: string;
  }>;
  cloudSaves: Array<{
    game: Game;
    updatedAt: string;
    sizeBytes: number;
    version: number;
  }>;
  bestScores: Array<{
    game: Game;
    score: number;
    rank: number;
    achievedAt: string;
  }>;
}> {
  const db = await readDb();
  const gameMap = new Map(db.games.map((g) => [g.id, g]));

  const favorites = db.favorites
    .filter((f) => f.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((f) => gameMap.get(f.gameId))
    .filter((g): g is Game => Boolean(g));

  const history = db.playHistory
    .filter((h) => h.userId === userId)
    .sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt))
    .map((h) => {
      const game = gameMap.get(h.gameId);
      if (!game) return null;
      return {
        game,
        playCount: h.playCount,
        playTimeSeconds: h.playTimeSeconds || 0,
        lastPlayedAt: h.lastPlayedAt,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const cloudSaves = db.cloudSaves
    .filter((c) => c.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((c) => {
      const game = gameMap.get(c.gameId);
      if (!game) return null;
      return {
        game,
        updatedAt: c.updatedAt,
        version: c.version,
        sizeBytes: Buffer.byteLength(JSON.stringify(c.saveData), "utf-8"),
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  // Compute player's best score and rank for each game they have scores on
  const userGameIds = new Set(
    db.leaderboard.filter((l) => l.userId === userId).map((l) => l.gameId)
  );
  const bestScores: Array<{
    game: Game;
    score: number;
    rank: number;
    achievedAt: string;
  }> = [];

  for (const gid of userGameIds) {
    const game = gameMap.get(gid);
    if (!game) continue;
    const bestByUser = new Map<string, LeaderboardEntry>();
    for (const entry of db.leaderboard) {
      if (entry.gameId !== gid) continue;
      const prev = bestByUser.get(entry.userId);
      if (!prev || entry.score > prev.score) {
        bestByUser.set(entry.userId, entry);
      }
    }
    const ranked = Array.from(bestByUser.values()).sort(
      (a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt)
    );
    const idx = ranked.findIndex((e) => e.userId === userId);
    if (idx >= 0) {
      bestScores.push({
        game,
        score: ranked[idx].score,
        rank: idx + 1,
        achievedAt: ranked[idx].createdAt,
      });
    }
  }
  bestScores.sort((a, b) => a.rank - b.rank || b.score - a.score);

  const totalPlayTimeSeconds = history.reduce((sum, h) => sum + h.playTimeSeconds, 0);
  const totalPlays = history.reduce((sum, h) => sum + h.playCount, 0);

  // Simple gamer XP formula: 10 XP per play + 2 XP per minute + 25 XP per leaderboard game
  const totalXp =
    totalPlays * 10 +
    Math.floor(totalPlayTimeSeconds / 60) * 2 +
    bestScores.length * 25;
  const level = Math.floor(totalXp / 100) + 1;
  const xpCurrent = totalXp % 100;
  const xpNext = 100;

  return {
    stats: {
      totalPlayTimeSeconds,
      totalPlays,
      gamesPlayedCount: history.length,
      favoritesCount: favorites.length,
      cloudSavesCount: cloudSaves.length,
      bestScoresCount: bestScores.length,
      level,
      xpCurrent,
      xpNext,
    },
    favorites,
    history,
    cloudSaves,
    bestScores,
  };
}

export async function getPublicProfileByUsername(username: string) {
  const db = await readDb();
  const target = db.users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (!target) return null;
  const data = await getUserProfileData(target.id);
  return {
    player: {
      id: target.id,
      username: target.username,
      bio: target.bio ?? "",
      avatarUrl: target.avatarUrl,
      bannerUrl: target.bannerUrl,
      avatarColor: target.avatarColor ?? "#C6FF00",
      role: target.role,
      createdAt: target.createdAt,
    },
    stats: data.stats,
    history: data.history,
    bestScores: data.bestScores,
    favorites: data.favorites,
  };
}

// ============================================================
// Reviews & Ratings
// ============================================================

function recalculateGameRating(db: DevDatabase, gameId: string): void {
  const game = db.games.find((g) => g.id === gameId);
  if (!game) return;
  const visible = db.reviews.filter((r) => r.gameId === gameId && !r.isHidden);
  game.reviewCount = visible.length;
  if (visible.length === 0) {
    game.avgRating = 0;
  } else {
    const sum = visible.reduce((acc, r) => acc + r.rating, 0);
    game.avgRating = Math.round((sum / visible.length) * 100) / 100;
  }
}

export async function listGameReviews(
  gameId: string,
  includeHidden = false
): Promise<Review[]> {
  const db = await readDb();
  return db.reviews
    .filter((r) => r.gameId === gameId && (includeHidden || !r.isHidden))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllReviews(): Promise<Array<Review & { gameTitle: string }>> {
  const db = await readDb();
  const gameMap = new Map(db.games.map((g) => [g.id, g.title]));
  return db.reviews
    .map((r) => ({
      ...r,
      gameTitle: gameMap.get(r.gameId) ?? "Unknown Game",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function upsertReview(
  gameId: string,
  user: User,
  rating: number,
  comment: string
): Promise<{ review?: Review; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    if (rating < 1 || rating > 5) return { error: "Đánh giá phải từ 1 đến 5 sao." };
    const cleanComment = comment.trim().slice(0, 1000);
    const now = new Date().toISOString();

    const existing = db.reviews.find(
      (r) => r.gameId === gameId && r.userId === user.id
    );
    if (existing) {
      existing.rating = rating;
      existing.comment = cleanComment;
      existing.updatedAt = now;
      recalculateGameRating(db, gameId);
      await writeDb(db);
      return { review: existing };
    }

    const review: Review = {
      id: crypto.randomUUID(),
      gameId,
      userId: user.id,
      username: user.username,
      rating,
      comment: cleanComment,
      isHidden: false,
      createdAt: now,
      updatedAt: now,
    };
    db.reviews.push(review);
    recalculateGameRating(db, gameId);
    await writeDb(db);
    return { review };
  });
}

export async function toggleReviewVisibility(reviewId: string): Promise<Review | null> {
  return enqueue(async () => {
    const db = await readDb();
    const review = db.reviews.find((r) => r.id === reviewId);
    if (!review) return null;
    review.isHidden = !review.isHidden;
    recalculateGameRating(db, review.gameId);
    await writeDb(db);
    return review;
  });
}

// ============================================================
// Leaderboard
// ============================================================

export async function getGameLeaderboard(
  gameId: string,
  limit = 20
): Promise<LeaderboardEntry[]> {
  const db = await readDb();
  // Best score per user for this game
  const bestByUser = new Map<string, LeaderboardEntry>();
  for (const entry of db.leaderboard) {
    if (entry.gameId !== gameId) continue;
    const prev = bestByUser.get(entry.userId);
    if (!prev || entry.score > prev.score) {
      bestByUser.set(entry.userId, entry);
    }
  }
  return Array.from(bestByUser.values())
    .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt))
    .slice(0, limit)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export async function listAllLeaderboardScores(): Promise<
  Array<LeaderboardEntry & { gameTitle: string }>
> {
  const db = await readDb();
  const gameMap = new Map(db.games.map((g) => [g.id, g.title]));
  return db.leaderboard
    .map((e) => ({
      ...e,
      gameTitle: gameMap.get(e.gameId) ?? "Unknown Game",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
}

export async function submitLeaderboardScore(
  gameId: string,
  user: User,
  score: number
): Promise<{ entry?: LeaderboardEntry; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const game = db.games.find((g) => g.id === gameId);
    if (!game) return { error: "Không tìm thấy game." };
    if (!Number.isFinite(score) || score < 0) {
      return { error: "Điểm số không hợp lệ." };
    }
    if (game.maxScoreLimit && score > game.maxScoreLimit) {
      return { error: "Điểm số vượt quá giới hạn hợp lệ của game." };
    }

    const entry: LeaderboardEntry = {
      id: crypto.randomUUID(),
      gameId,
      userId: user.id,
      username: user.username,
      score: Math.floor(score),
      createdAt: new Date().toISOString(),
    };
    db.leaderboard.push(entry);
    await writeDb(db);
    return { entry };
  });
}

export async function deleteLeaderboardScore(scoreId: string): Promise<boolean> {
  return enqueue(async () => {
    const db = await readDb();
    const before = db.leaderboard.length;
    db.leaderboard = db.leaderboard.filter((e) => e.id !== scoreId);
    if (db.leaderboard.length === before) return false;
    await writeDb(db);
    return true;
  });
}

// ============================================================
// Cloud Saves
// ============================================================

const MAX_CLOUD_SAVE_BYTES = 512 * 1024; // 512KB per game per user

export async function getCloudSave(
  userId: string,
  gameId: string
): Promise<CloudSave | null> {
  const db = await readDb();
  return (
    db.cloudSaves.find((c) => c.userId === userId && c.gameId === gameId) ?? null
  );
}

export async function upsertCloudSave(
  userId: string,
  gameId: string,
  saveData: Record<string, unknown>
): Promise<{ save?: CloudSave; error?: string }> {
  const size = Buffer.byteLength(JSON.stringify(saveData), "utf-8");
  if (size > MAX_CLOUD_SAVE_BYTES) {
    return { error: "Dữ liệu Cloud Save vượt quá giới hạn 512KB." };
  }

  return enqueue(async () => {
    const db = await readDb();
    const now = new Date().toISOString();
    const existing = db.cloudSaves.find(
      (c) => c.userId === userId && c.gameId === gameId
    );
    if (existing) {
      existing.saveData = saveData;
      existing.version += 1;
      existing.updatedAt = now;
      await writeDb(db);
      return { save: existing };
    }

    const save: CloudSave = {
      userId,
      gameId,
      saveData,
      version: 1,
      updatedAt: now,
    };
    db.cloudSaves.push(save);
    await writeDb(db);
    return { save };
  });
}

// ============================================================
// W-Points Wallet, Rewards Store & Cross-Game Inventory
// ============================================================

const DAILY_GAME_POINTS_CAP = 500;
const DAILY_CHECKIN_POINTS = 50;

function computeUserBalance(db: DevDatabase, userId: string): number {
  return db.walletTransactions
    .filter((t) => t.userId === userId)
    .reduce((sum, t) => sum + t.amount, 0);
}

function computeUserLevel(db: DevDatabase, userId: string): number {
  const history = db.playHistory.filter((h) => h.userId === userId);
  const totalPlays = history.reduce((sum, h) => sum + h.playCount, 0);
  const totalSeconds = history.reduce((sum, h) => sum + (h.playTimeSeconds || 0), 0);
  const scoredGames = new Set(
    db.leaderboard.filter((l) => l.userId === userId).map((l) => l.gameId)
  ).size;
  const totalXp = totalPlays * 10 + Math.floor(totalSeconds / 60) * 2 + scoredGames * 25;
  return Math.floor(totalXp / 100) + 1;
}

function getTodayDatePrefix(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getUserWalletAndInventory(userId: string): Promise<{
  points: number;
  level: number;
  checkedInToday: boolean;
  inventory: UserInventoryItem[];
  transactions: WalletTransaction[];
}> {
  const db = await readDb();
  const points = computeUserBalance(db, userId);
  const level = computeUserLevel(db, userId);
  const today = getTodayDatePrefix();
  const checkedInToday = db.walletTransactions.some(
    (t) =>
      t.userId === userId &&
      t.reason.startsWith("Điểm danh hàng ngày") &&
      t.createdAt.startsWith(today)
  );
  const inventory = db.inventory
    .filter((i) => i.userId === userId && i.quantity > 0)
    .sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt));
  const transactions = db.walletTransactions
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50);

  return { points, level, checkedInToday, inventory, transactions };
}

export async function claimDailyCheckIn(
  userId: string
): Promise<{ points?: number; earned?: number; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const today = getTodayDatePrefix();
    const already = db.walletTransactions.some(
      (t) =>
        t.userId === userId &&
        t.reason.startsWith("Điểm danh hàng ngày") &&
        t.createdAt.startsWith(today)
    );
    if (already) {
      return { error: "Bạn đã điểm danh nhận thưởng hôm nay rồi!" };
    }

    db.walletTransactions.push({
      id: crypto.randomUUID(),
      userId,
      amount: DAILY_CHECKIN_POINTS,
      reason: `Điểm danh hàng ngày (${today})`,
      createdAt: new Date().toISOString(),
    });
    await writeDb(db);
    return {
      earned: DAILY_CHECKIN_POINTS,
      points: computeUserBalance(db, userId),
    };
  });
}

export async function grantGamePoints(
  userId: string,
  gameId: string,
  rawAmount: number,
  reason: string
): Promise<{ points?: number; earned?: number; error?: string }> {
  const amount = Math.floor(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100) {
    return { error: "Số điểm thưởng mỗi lần phải từ 1 đến 100 W-Points." };
  }

  return enqueue(async () => {
    const db = await readDb();
    const today = getTodayDatePrefix();
    const earnedTodayFromGames = db.walletTransactions
      .filter(
        (t) =>
          t.userId === userId &&
          Boolean(t.gameId) &&
          t.amount > 0 &&
          t.createdAt.startsWith(today)
      )
      .reduce((sum, t) => sum + t.amount, 0);

    if (earnedTodayFromGames + amount > DAILY_GAME_POINTS_CAP) {
      return {
        error: `Đã đạt giới hạn ${DAILY_GAME_POINTS_CAP} W-Points/ngày từ game.`,
      };
    }

    const game = db.games.find((g) => g.id === gameId);
    const label = reason.trim().slice(0, 80) || `Thưởng từ game ${game?.title ?? ""}`;

    db.walletTransactions.push({
      id: crypto.randomUUID(),
      userId,
      gameId,
      amount,
      reason: label,
      createdAt: new Date().toISOString(),
    });
    await writeDb(db);
    return { earned: amount, points: computeUserBalance(db, userId) };
  });
}

export async function listRewards(includeInactive = false): Promise<RewardItem[]> {
  const db = await readDb();
  return db.rewards
    .filter((r) => includeInactive || r.isActive)
    .sort((a, b) => a.pointsCost - b.pointsCost);
}

export async function redeemReward(
  userId: string,
  rewardId: string
): Promise<{
  item?: UserInventoryItem;
  points?: number;
  error?: string;
}> {
  return enqueue(async () => {
    const db = await readDb();
    const reward = db.rewards.find((r) => r.id === rewardId && r.isActive);
    if (!reward) return { error: "Quà tặng không tồn tại hoặc đã ngừng phát hành." };

    const level = computeUserLevel(db, userId);
    if (level < reward.minLevel) {
      return {
        error: `Bạn cần đạt cấp LV.${reward.minLevel} để mở khóa quà này (hiện tại LV.${level}).`,
      };
    }

    if (reward.stock !== null && reward.stock <= 0) {
      return { error: "Quà tặng này đã hết số lượng." };
    }

    const balance = computeUserBalance(db, userId);
    if (balance < reward.pointsCost) {
      return {
        error: `Không đủ W-Points (cần ${reward.pointsCost}, bạn có ${balance}).`,
      };
    }

    // Deduct points
    const now = new Date().toISOString();
    db.walletTransactions.push({
      id: crypto.randomUUID(),
      userId,
      amount: -reward.pointsCost,
      reason: `Đổi quà: ${reward.title}`,
      createdAt: now,
    });

    if (reward.stock !== null) {
      reward.stock -= 1;
    }

    let item: UserInventoryItem;
    const claimedCode =
      reward.type === "giftcode"
        ? `WGAME-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto
            .randomBytes(2)
            .toString("hex")
            .toUpperCase()}`
        : undefined;

    // Stack non-giftcode items if user already owns them
    const existing =
      reward.type !== "giftcode"
        ? db.inventory.find((i) => i.userId === userId && i.code === reward.code)
        : undefined;

    if (existing) {
      existing.quantity += 1;
      existing.acquiredAt = now;
      item = existing;
    } else {
      item = {
        id: crypto.randomUUID(),
        userId,
        rewardId: reward.id,
        code: reward.code,
        title: reward.title,
        type: reward.type,
        iconEmoji: reward.iconEmoji,
        quantity: 1,
        claimedCode,
        acquiredAt: now,
      };
      db.inventory.push(item);
    }

    await writeDb(db);
    return { item, points: computeUserBalance(db, userId) };
  });
}

export async function consumeInventoryItem(
  userId: string,
  itemCode: string
): Promise<{ remaining?: number; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const item = db.inventory.find(
      (i) => i.userId === userId && i.code === itemCode && i.quantity > 0
    );
    if (!item) return { error: "Bạn không sở hữu vật phẩm này." };
    item.quantity -= 1;
    await writeDb(db);
    return { remaining: item.quantity };
  });
}

export async function createAdminReward(input: {
  code: string;
  title: string;
  description: string;
  type: RewardType;
  pointsCost: number;
  minLevel: number;
  iconEmoji: string;
  gameScope: string;
  stock: number | null;
}): Promise<{ reward?: RewardItem; error?: string }> {
  return enqueue(async () => {
    const db = await readDb();
    const cleanCode = input.code
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_");
    if (!cleanCode) return { error: "Mã vật phẩm không hợp lệ." };
    if (db.rewards.some((r) => r.code === cleanCode)) {
      return { error: `Mã vật phẩm "${cleanCode}" đã tồn tại.` };
    }
    const reward: RewardItem = {
      id: crypto.randomUUID(),
      code: cleanCode,
      title: input.title.trim(),
      description: input.description.trim(),
      type: input.type,
      pointsCost: Math.max(0, Math.floor(input.pointsCost)),
      minLevel: Math.max(1, Math.floor(input.minLevel)),
      iconEmoji: input.iconEmoji.trim() || "🎁",
      gameScope: input.gameScope.trim() || "all",
      stock: input.stock,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.rewards.push(reward);
    await writeDb(db);
    return { reward };
  });
}

export async function toggleAdminReward(id: string): Promise<RewardItem | null> {
  return enqueue(async () => {
    const db = await readDb();
    const reward = db.rewards.find((r) => r.id === id);
    if (!reward) return null;
    reward.isActive = !reward.isActive;
    await writeDb(db);
    return reward;
  });
}

export async function deleteAdminReward(id: string): Promise<boolean> {
  return enqueue(async () => {
    const db = await readDb();
    const before = db.rewards.length;
    db.rewards = db.rewards.filter((r) => r.id !== id);
    if (db.rewards.length === before) return false;
    await writeDb(db);
    return true;
  });
}

// ============================================================
// Admin Stats
// ============================================================

export async function getAdminStats() {
  const db = await readDb();
  return {
    totalGames: db.games.length,
    publishedGames: db.games.filter((g) => g.status === "published").length,
    totalPlays: db.games.reduce((acc, g) => acc + g.playCount, 0),
    totalUsers: db.users.length,
    totalReviews: db.reviews.length,
    totalScores: db.leaderboard.length,
  };
}

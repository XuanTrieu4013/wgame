import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import WebSocket from "ws";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AspectRatio,
  CloudSave,
  Game,
  GameStatus,
  LeaderboardEntry,
  Review,
  RewardItem,
  RewardType,
  User,
  UserInventoryItem,
  WalletTransaction,
} from "@/types";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

let cachedClient: SupabaseClient | null = null;

function sb(): SupabaseClient {
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: {
          transport: (typeof globalThis.WebSocket !== "undefined"
            ? globalThis.WebSocket
            : WebSocket) as unknown as typeof globalThis.WebSocket,
        },
      }
    );
  }
  return cachedClient;
}

// --- Row Mappers ---

function mapUser(r: Record<string, unknown>): User {
  return {
    id: String(r.id),
    email: String(r.email),
    username: String(r.username),
    bio: r.bio ? String(r.bio) : "",
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    bannerUrl: r.banner_url ? String(r.banner_url) : undefined,
    avatarColor: r.avatar_color ? String(r.avatar_color) : "#C6FF00",
    role: r.role === "admin" ? "admin" : "player",
    createdAt: String(r.created_at),
  };
}

function mapGame(r: Record<string, unknown>): Game {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    shortDescription: String(r.short_description ?? ""),
    description: String(r.description ?? ""),
    controlsGuide: String(r.controls_guide ?? ""),
    category: String(r.category ?? "Action"),
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
    thumbnailUrl: String(r.thumbnail_url ?? "/demo-thumb.svg"),
    storageBasePath: String(r.storage_base_path),
    entryFile: String(r.entry_file ?? "index.html"),
    version: String(r.version ?? "1.0.0"),
    aspectRatio: (r.aspect_ratio as AspectRatio) ?? "16:9",
    status: (r.status as GameStatus) ?? "published",
    playCount: Number(r.play_count ?? 0),
    avgRating: Number(r.avg_rating ?? 0),
    reviewCount: Number(r.review_count ?? 0),
    maxScoreLimit:
      r.max_score_limit !== null && r.max_score_limit !== undefined
        ? Number(r.max_score_limit)
        : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapReview(r: Record<string, unknown>): Review {
  return {
    id: String(r.id),
    gameId: String(r.game_id),
    userId: String(r.user_id),
    username: String(r.username),
    rating: Number(r.rating),
    comment: String(r.comment ?? ""),
    isHidden: Boolean(r.is_hidden),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapReward(r: Record<string, unknown>): RewardItem {
  return {
    id: String(r.id),
    code: String(r.code),
    title: String(r.title),
    description: String(r.description ?? ""),
    type: r.type as RewardType,
    pointsCost: Number(r.points_cost),
    minLevel: Number(r.min_level ?? 1),
    iconEmoji: String(r.icon_emoji ?? "🎁"),
    gameScope: String(r.game_scope ?? "all"),
    stock: r.stock !== null && r.stock !== undefined ? Number(r.stock) : null,
    isActive: Boolean(r.is_active),
    createdAt: String(r.created_at),
  };
}

function mapInventory(r: Record<string, unknown>): UserInventoryItem {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    rewardId: String(r.reward_id),
    code: String(r.code),
    title: String(r.title),
    type: r.type as RewardType,
    iconEmoji: String(r.icon_emoji ?? "🎁"),
    quantity: Number(r.quantity),
    claimedCode: r.claimed_code ? String(r.claimed_code) : undefined,
    acquiredAt: String(r.acquired_at),
  };
}

function mapTx(r: Record<string, unknown>): WalletTransaction {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    amount: Number(r.amount),
    reason: String(r.reason),
    gameId: r.game_id ? String(r.game_id) : undefined,
    createdAt: String(r.created_at),
  };
}

// --- Users & Auth ---

export async function sbFindUserById(id: string): Promise<User | null> {
  const { data } = await sb().from("wgame_users").select("*").eq("id", id).maybeSingle();
  return data ? mapUser(data) : null;
}

export async function sbAuthenticateUser(
  email: string,
  password: string
): Promise<User | null> {
  const clean = email.trim().toLowerCase();
  const { data } = await sb()
    .from("wgame_users")
    .select("*")
    .ilike("email", clean)
    .maybeSingle();
  if (!data) return null;
  const ok = await bcrypt.compare(password, String(data.password_hash));
  if (!ok) return null;

  // Promote to admin automatically if email matches ADMIN_EMAIL env
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail && clean === adminEmail && data.role !== "admin") {
    await sb().from("wgame_users").update({ role: "admin" }).eq("id", data.id);
    data.role = "admin";
  }

  return mapUser(data);
}

export async function sbRegisterUser(
  email: string,
  username: string,
  password: string
): Promise<{ user?: User; error?: string }> {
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

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const role = adminEmail && cleanEmail === adminEmail ? "admin" : "player";
  const passwordHash = await bcrypt.hash(password, 10);

  const { data, error } = await sb()
    .from("wgame_users")
    .insert({
      email: cleanEmail,
      username: cleanUsername,
      password_hash: passwordHash,
      role,
    })
    .select("*")
    .single();

  if (error) {
    if (error.message.includes("email")) return { error: "Email này đã được đăng ký." };
    if (error.message.includes("username"))
      return { error: "Tên hiển thị này đã có người dùng." };
    return { error: "Không thể đăng ký tài khoản." };
  }

  await sb().from("wallet_transactions").insert({
    user_id: data.id,
    amount: role === "admin" ? 500 : 150,
    reason: "Quà chào mừng thành viên mới",
  });

  return { user: mapUser(data) };
}

// --- Games ---

export async function sbListGames(options?: {
  includeAllStatuses?: boolean;
  category?: string;
  search?: string;
  sort?: "newest" | "popular" | "favorites" | "playtime" | "rating";
}): Promise<Game[]> {
  let q = sb().from("games").select("*");
  if (!options?.includeAllStatuses) {
    q = q.eq("status", "published");
  }
  if (options?.category && options.category !== "All") {
    q = q.ilike("category", options.category);
  }
  if (options?.sort === "popular") {
    q = q.order("play_count", { ascending: false });
  } else if (options?.sort === "rating") {
    q = q.order("avg_rating", { ascending: false });
  } else {
    q = q.order("created_at", { ascending: false });
  }

  const [{ data }, favRes, histRes] = await Promise.all([
    q,
    sb().from("favorites").select("game_id"),
    sb().from("play_history").select("game_id, play_time_seconds"),
  ]);

  const favCountMap = new Map<string, number>();
  for (const row of favRes.data ?? []) {
    const gid = String(row.game_id);
    favCountMap.set(gid, (favCountMap.get(gid) ?? 0) + 1);
  }
  const playTimeMap = new Map<string, number>();
  for (const row of histRes.data ?? []) {
    const gid = String(row.game_id);
    playTimeMap.set(
      gid,
      (playTimeMap.get(gid) ?? 0) + Number(row.play_time_seconds ?? 0)
    );
  }

  let games = (data ?? []).map((r) => ({
    ...mapGame(r),
    favoriteCount: favCountMap.get(String(r.id)) ?? 0,
    totalPlayTimeSeconds: playTimeMap.get(String(r.id)) ?? 0,
  }));

  if (options?.search?.trim()) {
    const s = options.search.trim().toLowerCase();
    games = games.filter(
      (g) =>
        g.title.toLowerCase().includes(s) ||
        g.shortDescription.toLowerCase().includes(s) ||
        g.tags.some((t) => t.toLowerCase().includes(s))
    );
  }

  if (options?.sort === "favorites") {
    games.sort(
      (a, b) =>
        (b.favoriteCount ?? 0) - (a.favoriteCount ?? 0) ||
        b.playCount - a.playCount
    );
  } else if (options?.sort === "playtime") {
    games.sort(
      (a, b) =>
        (b.totalPlayTimeSeconds ?? 0) - (a.totalPlayTimeSeconds ?? 0) ||
        b.playCount - a.playCount
    );
  }

  return games;
}

export async function sbGetGameBySlug(slug: string): Promise<Game | null> {
  const { data } = await sb().from("games").select("*").eq("slug", slug).maybeSingle();
  return data ? mapGame(data) : null;
}

export async function sbGetGameById(id: string): Promise<Game | null> {
  const { data } = await sb().from("games").select("*").eq("id", id).maybeSingle();
  return data ? mapGame(data) : null;
}

export async function sbCreateGame(
  input: Omit<
    Game,
    "id" | "playCount" | "avgRating" | "reviewCount" | "createdAt" | "updatedAt"
  >
): Promise<{ game?: Game; error?: string }> {
  const slug = input.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) return { error: "Slug game không hợp lệ." };

  const { data, error } = await sb()
    .from("games")
    .insert({
      slug,
      title: input.title,
      short_description: input.shortDescription,
      description: input.description,
      controls_guide: input.controlsGuide,
      category: input.category,
      tags: input.tags,
      thumbnail_url: input.thumbnailUrl,
      storage_base_path: input.storageBasePath,
      entry_file: input.entryFile,
      version: input.version,
      aspect_ratio: input.aspectRatio,
      status: input.status,
      max_score_limit: input.maxScoreLimit ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return { error: error.message.includes("slug") ? `Slug "${slug}" đã tồn tại.` : error.message };
  }
  return { game: mapGame(data) };
}

export async function sbUpdateGame(
  id: string,
  patch: Partial<
    Omit<Game, "id" | "playCount" | "avgRating" | "reviewCount" | "createdAt">
  >
): Promise<{ game?: Game; error?: string }> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.slug !== undefined) row.slug = patch.slug;
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.shortDescription !== undefined) row.short_description = patch.shortDescription;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.controlsGuide !== undefined) row.controls_guide = patch.controlsGuide;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.tags !== undefined) row.tags = patch.tags;
  if (patch.thumbnailUrl !== undefined) row.thumbnail_url = patch.thumbnailUrl;
  if (patch.storageBasePath !== undefined) row.storage_base_path = patch.storageBasePath;
  if (patch.entryFile !== undefined) row.entry_file = patch.entryFile;
  if (patch.version !== undefined) row.version = patch.version;
  if (patch.aspectRatio !== undefined) row.aspect_ratio = patch.aspectRatio;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.maxScoreLimit !== undefined) row.max_score_limit = patch.maxScoreLimit;

  const { data, error } = await sb()
    .from("games")
    .update(row)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return { error: error.message };
  return { game: mapGame(data) };
}

export async function sbDeleteGame(id: string): Promise<boolean> {
  const { error } = await sb().from("games").delete().eq("id", id);
  return !error;
}

export async function sbRecordGamePlay(gameId: string, userId?: string): Promise<void> {
  const { data: g } = await sb().from("games").select("play_count").eq("id", gameId).maybeSingle();
  if (g) {
    await sb()
      .from("games")
      .update({ play_count: Number(g.play_count ?? 0) + 1 })
      .eq("id", gameId);
  }
  if (userId) {
    const { data: existing } = await sb()
      .from("play_history")
      .select("play_count, play_time_seconds")
      .eq("user_id", userId)
      .eq("game_id", gameId)
      .maybeSingle();

    await sb().from("play_history").upsert({
      user_id: userId,
      game_id: gameId,
      play_count: Number(existing?.play_count ?? 0) + 1,
      play_time_seconds: Number(existing?.play_time_seconds ?? 0),
      last_played_at: new Date().toISOString(),
    });
  }
}

export async function sbAddPlayTime(
  userId: string,
  gameId: string,
  deltaSeconds: number
): Promise<{ playTimeSeconds: number }> {
  const clamped = Math.max(0, Math.min(300, Math.floor(deltaSeconds)));
  if (clamped === 0) return { playTimeSeconds: 0 };

  const { data: existing } = await sb()
    .from("play_history")
    .select("play_count, play_time_seconds")
    .eq("user_id", userId)
    .eq("game_id", gameId)
    .maybeSingle();

  const nextSeconds = Number(existing?.play_time_seconds ?? 0) + clamped;
  await sb().from("play_history").upsert({
    user_id: userId,
    game_id: gameId,
    play_count: Number(existing?.play_count ?? 1),
    play_time_seconds: nextSeconds,
    last_played_at: new Date().toISOString(),
  });
  return { playTimeSeconds: nextSeconds };
}

// --- Favorites & Profile ---

export async function sbIsGameFavorited(userId: string, gameId: string): Promise<boolean> {
  const { data } = await sb()
    .from("favorites")
    .select("game_id")
    .eq("user_id", userId)
    .eq("game_id", gameId)
    .maybeSingle();
  return Boolean(data);
}

export async function sbToggleFavorite(
  userId: string,
  gameId: string
): Promise<{ favorited: boolean }> {
  const exists = await sbIsGameFavorited(userId, gameId);
  if (exists) {
    await sb().from("favorites").delete().eq("user_id", userId).eq("game_id", gameId);
    return { favorited: false };
  }
  await sb().from("favorites").insert({ user_id: userId, game_id: gameId });
  return { favorited: true };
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

export async function sbUpdateUserProfile(
  userId: string,
  patch: {
    username?: string;
    bio?: string;
    avatarColor?: string;
    avatarUrl?: string;
    bannerUrl?: string;
  }
): Promise<{ user?: User; error?: string }> {
  const row: Record<string, unknown> = {};
  if (patch.username !== undefined) {
    const clean = patch.username.trim();
    if (clean.length < 3 || clean.length > 24) {
      return { error: "Tên hiển thị phải từ 3 đến 24 ký tự." };
    }
    row.username = clean;
  }
  if (patch.bio !== undefined) row.bio = patch.bio.trim().slice(0, 240);
  if (patch.avatarColor && /^#[0-9a-fA-F]{6}$/.test(patch.avatarColor)) {
    row.avatar_color = patch.avatarColor;
  }
  if (patch.avatarUrl !== undefined) {
    const clean = patch.avatarUrl.trim();
    if (!isSafeMediaUrl(clean)) {
      return { error: "Đường dẫn ảnh đại diện không hợp lệ." };
    }
    row.avatar_url = clean || null;
  }
  if (patch.bannerUrl !== undefined) {
    const clean = patch.bannerUrl.trim();
    if (!isSafeMediaUrl(clean)) {
      return { error: "Đường dẫn ảnh nền không hợp lệ." };
    }
    row.banner_url = clean || null;
  }

  const { data, error } = await sb()
    .from("wgame_users")
    .update(row)
    .eq("id", userId)
    .select("*")
    .single();
  if (error) {
    return {
      error: error.message.includes("username")
        ? "Tên hiển thị này đã có người dùng."
        : error.message,
    };
  }
  if (row.username) {
    await Promise.all([
      sb().from("reviews").update({ username: row.username }).eq("user_id", userId),
      sb().from("leaderboard_scores").update({ username: row.username }).eq("user_id", userId),
    ]);
  }
  return { user: mapUser(data) };
}

export async function sbGetUserProfileData(userId: string) {
  const [gamesRes, favRes, histRes, saveRes, lbRes] = await Promise.all([
    sb().from("games").select("*"),
    sb().from("favorites").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    sb().from("play_history").select("*").eq("user_id", userId).order("last_played_at", { ascending: false }),
    sb().from("cloud_saves").select("*").eq("user_id", userId).order("updated_at", { ascending: false }),
    sb().from("leaderboard_scores").select("*"),
  ]);

  const games = (gamesRes.data ?? []).map(mapGame);
  const gameMap = new Map(games.map((g) => [g.id, g]));

  const favorites = (favRes.data ?? [])
    .map((f) => gameMap.get(String(f.game_id)))
    .filter((g): g is Game => Boolean(g));

  const history = (histRes.data ?? [])
    .map((h) => {
      const game = gameMap.get(String(h.game_id));
      if (!game) return null;
      return {
        game,
        playCount: Number(h.play_count ?? 1),
        playTimeSeconds: Number(h.play_time_seconds ?? 0),
        lastPlayedAt: String(h.last_played_at),
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const cloudSaves = (saveRes.data ?? [])
    .map((c) => {
      const game = gameMap.get(String(c.game_id));
      if (!game) return null;
      return {
        game,
        updatedAt: String(c.updated_at),
        version: Number(c.version ?? 1),
        sizeBytes: Buffer.byteLength(JSON.stringify(c.save_data ?? {}), "utf-8"),
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const allScores = (lbRes.data ?? []).map((e) => ({
    id: String(e.id),
    gameId: String(e.game_id),
    userId: String(e.user_id),
    username: String(e.username),
    score: Number(e.score),
    createdAt: String(e.created_at),
  }));

  const userGameIds = new Set(
    allScores.filter((l) => l.userId === userId).map((l) => l.gameId)
  );
  const bestScores: Array<{ game: Game; score: number; rank: number; achievedAt: string }> = [];

  for (const gid of userGameIds) {
    const game = gameMap.get(gid);
    if (!game) continue;
    const bestByUser = new Map<string, LeaderboardEntry>();
    for (const entry of allScores) {
      if (entry.gameId !== gid) continue;
      const prev = bestByUser.get(entry.userId);
      if (!prev || entry.score > prev.score) bestByUser.set(entry.userId, entry);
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

  const totalPlayTimeSeconds = history.reduce((s, h) => s + h.playTimeSeconds, 0);
  const totalPlays = history.reduce((s, h) => s + h.playCount, 0);
  const totalXp =
    totalPlays * 10 + Math.floor(totalPlayTimeSeconds / 60) * 2 + bestScores.length * 25;

  return {
    stats: {
      totalPlayTimeSeconds,
      totalPlays,
      gamesPlayedCount: history.length,
      favoritesCount: favorites.length,
      cloudSavesCount: cloudSaves.length,
      bestScoresCount: bestScores.length,
      level: Math.floor(totalXp / 100) + 1,
      xpCurrent: totalXp % 100,
      xpNext: 100,
    },
    favorites,
    history,
    cloudSaves,
    bestScores,
  };
}

export async function sbGetPublicProfileByUsername(username: string) {
  const { data } = await sb()
    .from("wgame_users")
    .select("*")
    .ilike("username", username.trim())
    .maybeSingle();
  if (!data) return null;
  const u = mapUser(data);
  const profile = await sbGetUserProfileData(u.id);
  return {
    player: {
      id: u.id,
      username: u.username,
      bio: u.bio ?? "",
      avatarUrl: u.avatarUrl,
      bannerUrl: u.bannerUrl,
      avatarColor: u.avatarColor ?? "#C6FF00",
      role: u.role,
      createdAt: u.createdAt,
    },
    stats: profile.stats,
    history: profile.history,
    bestScores: profile.bestScores,
    favorites: profile.favorites,
  };
}

// --- Reviews ---

async function sbRecalcRating(gameId: string) {
  const { data } = await sb()
    .from("reviews")
    .select("rating")
    .eq("game_id", gameId)
    .eq("is_hidden", false);
  const list = data ?? [];
  const count = list.length;
  const avg =
    count === 0
      ? 0
      : Math.round((list.reduce((s, r) => s + Number(r.rating), 0) / count) * 100) / 100;
  await sb().from("games").update({ avg_rating: avg, review_count: count }).eq("id", gameId);
}

export async function sbListGameReviews(gameId: string, includeHidden = false): Promise<Review[]> {
  let q = sb().from("reviews").select("*").eq("game_id", gameId).order("created_at", { ascending: false });
  if (!includeHidden) q = q.eq("is_hidden", false);
  const { data } = await q;
  return (data ?? []).map(mapReview);
}

export async function sbListAllReviews() {
  const [revRes, gamesRes] = await Promise.all([
    sb().from("reviews").select("*").order("created_at", { ascending: false }),
    sb().from("games").select("id, title"),
  ]);
  const gameMap = new Map((gamesRes.data ?? []).map((g) => [String(g.id), String(g.title)]));
  return (revRes.data ?? []).map((r) => ({
    ...mapReview(r),
    gameTitle: gameMap.get(String(r.game_id)) ?? "Unknown Game",
  }));
}

export async function sbUpsertReview(
  gameId: string,
  user: User,
  rating: number,
  comment: string
): Promise<{ review?: Review; error?: string }> {
  if (rating < 1 || rating > 5) return { error: "Đánh giá phải từ 1 đến 5 sao." };
  const now = new Date().toISOString();
  const { data, error } = await sb()
    .from("reviews")
    .upsert(
      {
        game_id: gameId,
        user_id: user.id,
        username: user.username,
        rating,
        comment: comment.trim().slice(0, 1000),
        updated_at: now,
      },
      { onConflict: "user_id,game_id" }
    )
    .select("*")
    .single();
  if (error) return { error: error.message };
  await sbRecalcRating(gameId);
  return { review: mapReview(data) };
}

export async function sbToggleReviewVisibility(reviewId: string): Promise<Review | null> {
  const { data: existing } = await sb().from("reviews").select("*").eq("id", reviewId).maybeSingle();
  if (!existing) return null;
  const { data } = await sb()
    .from("reviews")
    .update({ is_hidden: !existing.is_hidden })
    .eq("id", reviewId)
    .select("*")
    .single();
  await sbRecalcRating(String(existing.game_id));
  return data ? mapReview(data) : null;
}

// --- Leaderboard ---

export async function sbGetGameLeaderboard(gameId: string, limit = 20): Promise<LeaderboardEntry[]> {
  const { data } = await sb()
    .from("leaderboard_scores")
    .select("*")
    .eq("game_id", gameId)
    .order("score", { ascending: false });
  const bestByUser = new Map<string, LeaderboardEntry>();
  for (const r of data ?? []) {
    const uid = String(r.user_id);
    if (!bestByUser.has(uid)) {
      bestByUser.set(uid, {
        id: String(r.id),
        gameId: String(r.game_id),
        userId: uid,
        username: String(r.username),
        score: Number(r.score),
        createdAt: String(r.created_at),
      });
    }
  }
  return Array.from(bestByUser.values())
    .slice(0, limit)
    .map((e, idx) => ({ ...e, rank: idx + 1 }));
}

export async function sbListAllLeaderboardScores() {
  const [lbRes, gamesRes] = await Promise.all([
    sb().from("leaderboard_scores").select("*").order("created_at", { ascending: false }).limit(100),
    sb().from("games").select("id, title"),
  ]);
  const gameMap = new Map((gamesRes.data ?? []).map((g) => [String(g.id), String(g.title)]));
  return (lbRes.data ?? []).map((r) => ({
    id: String(r.id),
    gameId: String(r.game_id),
    userId: String(r.user_id),
    username: String(r.username),
    score: Number(r.score),
    createdAt: String(r.created_at),
    gameTitle: gameMap.get(String(r.game_id)) ?? "Unknown Game",
  }));
}

export async function sbSubmitLeaderboardScore(
  gameId: string,
  user: User,
  score: number
): Promise<{ entry?: LeaderboardEntry; error?: string }> {
  const game = await sbGetGameById(gameId);
  if (!game) return { error: "Không tìm thấy game." };
  if (!Number.isFinite(score) || score < 0) return { error: "Điểm số không hợp lệ." };
  if (game.maxScoreLimit && score > game.maxScoreLimit) {
    return { error: "Điểm số vượt quá giới hạn hợp lệ của game." };
  }
  const { data, error } = await sb()
    .from("leaderboard_scores")
    .insert({
      game_id: gameId,
      user_id: user.id,
      username: user.username,
      score: Math.floor(score),
    })
    .select("*")
    .single();
  if (error) return { error: error.message };
  return {
    entry: {
      id: String(data.id),
      gameId: String(data.game_id),
      userId: String(data.user_id),
      username: String(data.username),
      score: Number(data.score),
      createdAt: String(data.created_at),
    },
  };
}

export async function sbDeleteLeaderboardScore(scoreId: string): Promise<boolean> {
  const { error } = await sb().from("leaderboard_scores").delete().eq("id", scoreId);
  return !error;
}

// --- Cloud Saves ---

export async function sbGetCloudSave(userId: string, gameId: string): Promise<CloudSave | null> {
  const { data } = await sb()
    .from("cloud_saves")
    .select("*")
    .eq("user_id", userId)
    .eq("game_id", gameId)
    .maybeSingle();
  if (!data) return null;
  return {
    userId: String(data.user_id),
    gameId: String(data.game_id),
    saveData: (data.save_data as Record<string, unknown>) ?? {},
    version: Number(data.version ?? 1),
    updatedAt: String(data.updated_at),
  };
}

export async function sbUpsertCloudSave(
  userId: string,
  gameId: string,
  saveData: Record<string, unknown>
): Promise<{ save?: CloudSave; error?: string }> {
  if (Buffer.byteLength(JSON.stringify(saveData), "utf-8") > 512 * 1024) {
    return { error: "Dữ liệu Cloud Save vượt quá giới hạn 512KB." };
  }
  const existing = await sbGetCloudSave(userId, gameId);
  const nextVersion = (existing?.version ?? 0) + 1;
  const now = new Date().toISOString();
  const { error } = await sb().from("cloud_saves").upsert({
    user_id: userId,
    game_id: gameId,
    save_data: saveData,
    version: nextVersion,
    updated_at: now,
  });
  if (error) return { error: error.message };
  return {
    save: { userId, gameId, saveData, version: nextVersion, updatedAt: now },
  };
}

export async function sbDeleteCloudSave(userId: string, gameId: string): Promise<boolean> {
  const { error } = await sb()
    .from("cloud_saves")
    .delete()
    .eq("user_id", userId)
    .eq("game_id", gameId);
  return !error;
}

// --- W-Points, Rewards & Inventory ---

export async function sbGetUserWalletAndInventory(userId: string) {
  const [txRes, invRes, profile] = await Promise.all([
    sb().from("wallet_transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    sb().from("user_inventory").select("*").eq("user_id", userId).gt("quantity", 0).order("acquired_at", { ascending: false }),
    sbGetUserProfileData(userId),
  ]);
  const transactions = (txRes.data ?? []).map(mapTx);
  const points = transactions.reduce((s, t) => s + t.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const checkedInToday = transactions.some(
    (t) => t.reason.startsWith("Điểm danh hàng ngày") && t.createdAt.startsWith(today)
  );
  return {
    points,
    level: profile.stats.level,
    checkedInToday,
    inventory: (invRes.data ?? []).map(mapInventory),
    transactions: transactions.slice(0, 50),
  };
}

export async function sbClaimDailyCheckIn(userId: string) {
  const wallet = await sbGetUserWalletAndInventory(userId);
  if (wallet.checkedInToday) {
    return { error: "Bạn đã điểm danh nhận thưởng hôm nay rồi!" };
  }
  const today = new Date().toISOString().slice(0, 10);
  await sb().from("wallet_transactions").insert({
    user_id: userId,
    amount: 50,
    reason: `Điểm danh hàng ngày (${today})`,
  });
  return { earned: 50, points: wallet.points + 50 };
}

export async function sbGrantGamePoints(
  userId: string,
  gameId: string,
  rawAmount: number,
  reason: string
) {
  const amount = Math.floor(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100) {
    return { error: "Số điểm thưởng mỗi lần phải từ 1 đến 100 W-Points." };
  }
  const wallet = await sbGetUserWalletAndInventory(userId);
  const today = new Date().toISOString().slice(0, 10);
  const earnedToday = wallet.transactions
    .filter((t) => Boolean(t.gameId) && t.amount > 0 && t.createdAt.startsWith(today))
    .reduce((s, t) => s + t.amount, 0);
  if (earnedToday + amount > 500) {
    return { error: "Đã đạt giới hạn 500 W-Points/ngày từ game." };
  }
  await sb().from("wallet_transactions").insert({
    user_id: userId,
    game_id: gameId,
    amount,
    reason: reason.trim().slice(0, 80) || "Thưởng từ game",
  });
  return { earned: amount, points: wallet.points + amount };
}

export async function sbListRewards(includeInactive = false): Promise<RewardItem[]> {
  let q = sb().from("rewards").select("*").order("points_cost", { ascending: true });
  if (!includeInactive) q = q.eq("is_active", true);
  const { data } = await q;
  return (data ?? []).map(mapReward);
}

export async function sbRedeemReward(userId: string, rewardId: string) {
  const { data: rRow } = await sb()
    .from("rewards")
    .select("*")
    .eq("id", rewardId)
    .eq("is_active", true)
    .maybeSingle();
  if (!rRow) return { error: "Quà tặng không tồn tại hoặc đã ngừng phát hành." };
  const reward = mapReward(rRow);
  const wallet = await sbGetUserWalletAndInventory(userId);

  if (wallet.level < reward.minLevel) {
    return { error: `Bạn cần đạt cấp LV.${reward.minLevel} để mở khóa quà này.` };
  }
  if (reward.stock !== null && reward.stock <= 0) {
    return { error: "Quà tặng này đã hết số lượng." };
  }
  if (wallet.points < reward.pointsCost) {
    return { error: `Không đủ W-Points (cần ${reward.pointsCost}, bạn có ${wallet.points}).` };
  }

  await sb().from("wallet_transactions").insert({
    user_id: userId,
    amount: -reward.pointsCost,
    reason: `Đổi quà: ${reward.title}`,
  });

  if (reward.stock !== null) {
    await sb().from("rewards").update({ stock: reward.stock - 1 }).eq("id", reward.id);
  }

  const claimedCode =
    reward.type === "giftcode"
      ? `WGAME-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto
          .randomBytes(2)
          .toString("hex")
          .toUpperCase()}`
      : null;

  if (reward.type !== "giftcode") {
    const existing = wallet.inventory.find((i) => i.code === reward.code);
    if (existing) {
      const { data: updated } = await sb()
        .from("user_inventory")
        .update({ quantity: existing.quantity + 1, acquired_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("*")
        .single();
      return {
        item: updated ? mapInventory(updated) : existing,
        points: wallet.points - reward.pointsCost,
      };
    }
  }

  const { data: inserted } = await sb()
    .from("user_inventory")
    .insert({
      user_id: userId,
      reward_id: reward.id,
      code: reward.code,
      title: reward.title,
      type: reward.type,
      icon_emoji: reward.iconEmoji,
      quantity: 1,
      claimed_code: claimedCode,
    })
    .select("*")
    .single();

  return {
    item: inserted ? mapInventory(inserted) : undefined,
    points: wallet.points - reward.pointsCost,
  };
}

export async function sbConsumeInventoryItem(userId: string, itemCode: string) {
  const { data: item } = await sb()
    .from("user_inventory")
    .select("*")
    .eq("user_id", userId)
    .eq("code", itemCode)
    .gt("quantity", 0)
    .maybeSingle();
  if (!item) return { error: "Bạn không sở hữu vật phẩm này." };
  const remaining = Number(item.quantity) - 1;
  await sb().from("user_inventory").update({ quantity: remaining }).eq("id", item.id);
  return { remaining };
}

export async function sbCreateAdminReward(input: {
  code: string;
  title: string;
  description: string;
  type: RewardType;
  pointsCost: number;
  minLevel: number;
  iconEmoji: string;
  gameScope: string;
  stock: number | null;
}) {
  const cleanCode = input.code.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
  const { data, error } = await sb()
    .from("rewards")
    .insert({
      code: cleanCode,
      title: input.title.trim(),
      description: input.description.trim(),
      type: input.type,
      points_cost: Math.max(0, Math.floor(input.pointsCost)),
      min_level: Math.max(1, Math.floor(input.minLevel)),
      icon_emoji: input.iconEmoji.trim() || "🎁",
      game_scope: input.gameScope.trim() || "all",
      stock: input.stock,
      is_active: true,
    })
    .select("*")
    .single();
  if (error) return { error: error.message };
  return { reward: mapReward(data) };
}

export async function sbToggleAdminReward(id: string): Promise<RewardItem | null> {
  const { data: existing } = await sb().from("rewards").select("is_active").eq("id", id).maybeSingle();
  if (!existing) return null;
  const { data } = await sb()
    .from("rewards")
    .update({ is_active: !existing.is_active })
    .eq("id", id)
    .select("*")
    .single();
  return data ? mapReward(data) : null;
}

export async function sbDeleteAdminReward(id: string): Promise<boolean> {
  const { error } = await sb().from("rewards").delete().eq("id", id);
  return !error;
}

export async function sbGetAdminStats() {
  const [gamesRes, usersRes, revRes, lbRes] = await Promise.all([
    sb().from("games").select("status, play_count"),
    sb().from("wgame_users").select("id", { count: "exact", head: true }),
    sb().from("reviews").select("id", { count: "exact", head: true }),
    sb().from("leaderboard_scores").select("id", { count: "exact", head: true }),
  ]);
  const games = gamesRes.data ?? [];
  return {
    totalGames: games.length,
    publishedGames: games.filter((g) => g.status === "published").length,
    totalPlays: games.reduce((s, g) => s + Number(g.play_count ?? 0), 0),
    totalUsers: usersRes.count ?? 0,
    totalReviews: revRes.count ?? 0,
    totalScores: lbRes.count ?? 0,
  };
}

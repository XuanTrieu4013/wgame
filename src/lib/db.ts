import * as local from "./db-local";
import * as sb from "./db-supabase";

const useSb = () => sb.isSupabaseConfigured();

export const findUserById: typeof local.findUserById = (...args) =>
  useSb() ? sb.sbFindUserById(...args) : local.findUserById(...args);

export const authenticateUser: typeof local.authenticateUser = (...args) =>
  useSb() ? sb.sbAuthenticateUser(...args) : local.authenticateUser(...args);

export const registerUser: typeof local.registerUser = (...args) =>
  useSb() ? sb.sbRegisterUser(...args) : local.registerUser(...args);

export const listGames: typeof local.listGames = (...args) =>
  useSb() ? sb.sbListGames(...args) : local.listGames(...args);

export const getGameBySlug: typeof local.getGameBySlug = (...args) =>
  useSb() ? sb.sbGetGameBySlug(...args) : local.getGameBySlug(...args);

export const getGameById: typeof local.getGameById = (...args) =>
  useSb() ? sb.sbGetGameById(...args) : local.getGameById(...args);

export const createGame: typeof local.createGame = (...args) =>
  useSb() ? sb.sbCreateGame(...args) : local.createGame(...args);

export const updateGame: typeof local.updateGame = (...args) =>
  useSb() ? sb.sbUpdateGame(...args) : local.updateGame(...args);

export const deleteGame: typeof local.deleteGame = (...args) =>
  useSb() ? sb.sbDeleteGame(...args) : local.deleteGame(...args);

export const recordGamePlay: typeof local.recordGamePlay = (...args) =>
  useSb() ? sb.sbRecordGamePlay(...args) : local.recordGamePlay(...args);

export const addPlayTime: typeof local.addPlayTime = (...args) =>
  useSb() ? sb.sbAddPlayTime(...args) : local.addPlayTime(...args);

export const isGameFavorited: typeof local.isGameFavorited = (...args) =>
  useSb() ? sb.sbIsGameFavorited(...args) : local.isGameFavorited(...args);

export const toggleFavorite: typeof local.toggleFavorite = (...args) =>
  useSb() ? sb.sbToggleFavorite(...args) : local.toggleFavorite(...args);

export const updateUserProfile: typeof local.updateUserProfile = (...args) =>
  useSb() ? sb.sbUpdateUserProfile(...args) : local.updateUserProfile(...args);

export const deleteCloudSave: typeof local.deleteCloudSave = (...args) =>
  useSb() ? sb.sbDeleteCloudSave(...args) : local.deleteCloudSave(...args);

export const getUserProfileData: typeof local.getUserProfileData = (...args) =>
  useSb() ? sb.sbGetUserProfileData(...args) : local.getUserProfileData(...args);

export const getPublicProfileByUsername: typeof local.getPublicProfileByUsername = (
  ...args
) =>
  useSb()
    ? sb.sbGetPublicProfileByUsername(...args)
    : local.getPublicProfileByUsername(...args);

export const listGameReviews: typeof local.listGameReviews = (...args) =>
  useSb() ? sb.sbListGameReviews(...args) : local.listGameReviews(...args);

export const listAllReviews: typeof local.listAllReviews = (...args) =>
  useSb() ? sb.sbListAllReviews(...args) : local.listAllReviews(...args);

export const upsertReview: typeof local.upsertReview = (...args) =>
  useSb() ? sb.sbUpsertReview(...args) : local.upsertReview(...args);

export const toggleReviewVisibility: typeof local.toggleReviewVisibility = (
  ...args
) =>
  useSb()
    ? sb.sbToggleReviewVisibility(...args)
    : local.toggleReviewVisibility(...args);

export const getGameLeaderboard: typeof local.getGameLeaderboard = (...args) =>
  useSb() ? sb.sbGetGameLeaderboard(...args) : local.getGameLeaderboard(...args);

export const listAllLeaderboardScores: typeof local.listAllLeaderboardScores = (
  ...args
) =>
  useSb()
    ? sb.sbListAllLeaderboardScores(...args)
    : local.listAllLeaderboardScores(...args);

export const submitLeaderboardScore: typeof local.submitLeaderboardScore = (
  ...args
) =>
  useSb()
    ? sb.sbSubmitLeaderboardScore(...args)
    : local.submitLeaderboardScore(...args);

export const deleteLeaderboardScore: typeof local.deleteLeaderboardScore = (
  ...args
) =>
  useSb()
    ? sb.sbDeleteLeaderboardScore(...args)
    : local.deleteLeaderboardScore(...args);

export const getCloudSave: typeof local.getCloudSave = (...args) =>
  useSb() ? sb.sbGetCloudSave(...args) : local.getCloudSave(...args);

export const upsertCloudSave: typeof local.upsertCloudSave = (...args) =>
  useSb() ? sb.sbUpsertCloudSave(...args) : local.upsertCloudSave(...args);

export const getUserWalletAndInventory: typeof local.getUserWalletAndInventory = (
  ...args
) =>
  useSb()
    ? sb.sbGetUserWalletAndInventory(...args)
    : local.getUserWalletAndInventory(...args);

export const claimDailyCheckIn: typeof local.claimDailyCheckIn = (...args) =>
  useSb() ? sb.sbClaimDailyCheckIn(...args) : local.claimDailyCheckIn(...args);

export const grantGamePoints: typeof local.grantGamePoints = (...args) =>
  useSb() ? sb.sbGrantGamePoints(...args) : local.grantGamePoints(...args);

export const listRewards: typeof local.listRewards = (...args) =>
  useSb() ? sb.sbListRewards(...args) : local.listRewards(...args);

export const redeemReward: typeof local.redeemReward = (...args) =>
  useSb() ? sb.sbRedeemReward(...args) : local.redeemReward(...args);

export const consumeInventoryItem: typeof local.consumeInventoryItem = (
  ...args
) =>
  useSb()
    ? sb.sbConsumeInventoryItem(...args)
    : local.consumeInventoryItem(...args);

export const createAdminReward: typeof local.createAdminReward = (...args) =>
  useSb() ? sb.sbCreateAdminReward(...args) : local.createAdminReward(...args);

export const toggleAdminReward: typeof local.toggleAdminReward = (...args) =>
  useSb() ? sb.sbToggleAdminReward(...args) : local.toggleAdminReward(...args);

export const deleteAdminReward: typeof local.deleteAdminReward = (...args) =>
  useSb() ? sb.sbDeleteAdminReward(...args) : local.deleteAdminReward(...args);

export const getAdminStats: typeof local.getAdminStats = (...args) =>
  useSb() ? sb.sbGetAdminStats(...args) : local.getAdminStats(...args);

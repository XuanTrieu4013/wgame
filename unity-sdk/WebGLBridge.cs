using System;
using System.Runtime.InteropServices;
using UnityEngine;

namespace WGame
{
    [Serializable]
    public class InventoryEntry
    {
        public string code = "";
        public int quantity = 0;
    }

    [Serializable]
    public class PlayerInfo
    {
        public bool isGuest = true;
        public string userId = "";
        public string username = "Khách vãng lai";
        public int level = 1;
        public int points = 0;
        public InventoryEntry[] inventory = Array.Empty<InventoryEntry>();
    }

    /// <summary>
    /// Gắn script này lên một GameObject tồn tại xuyên suốt (DontDestroyOnLoad) trong Unity
    /// để kết nối Leaderboard và Cloud Save với trang web WGAME.
    /// </summary>
    public class WebGLBridge : MonoBehaviour
    {
        public static WebGLBridge Instance { get; private set; }

        public PlayerInfo CurrentPlayer { get; private set; } = new PlayerInfo();

        public event Action<PlayerInfo> PlayerInitialized;
        public event Action<string> CloudDataLoaded;

#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")]
        private static extern void WGAME_InitBridge(string gameObjectName);

        [DllImport("__Internal")]
        private static extern void WGAME_RequestCloudSave();

        [DllImport("__Internal")]
        private static extern void WGAME_SaveCloudData(string json);

        [DllImport("__Internal")]
        private static extern void WGAME_SubmitScore(int score);

        [DllImport("__Internal")]
        private static extern void WGAME_EarnPoints(int amount, string reason);

        [DllImport("__Internal")]
        private static extern void WGAME_ConsumeItem(string itemCode);
#endif

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        private void Start()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_InitBridge(gameObject.name);
#else
            Debug.Log("[WGAME] Running in Unity Editor (mock guest mode).");
            OnPlayerInitialized(JsonUtility.ToJson(new PlayerInfo()));
#endif
        }

        /// <summary>
        /// Yêu cầu tải dữ liệu Cloud Save từ trang web.
        /// </summary>
        public void LoadCloudSave()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_RequestCloudSave();
#else
            var local = PlayerPrefs.GetString("WGAME_EDITOR_SAVE", "");
            OnCloudDataLoaded(local);
#endif
        }

        /// <summary>
        /// Lưu dữ liệu JSON lên Cloud Save của tài khoản người chơi.
        /// </summary>
        public void SaveCloudData(object data)
        {
            string json = JsonUtility.ToJson(data);
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_SaveCloudData(json);
#else
            PlayerPrefs.SetString("WGAME_EDITOR_SAVE", json);
            PlayerPrefs.Save();
            Debug.Log("[WGAME Editor] Saved locally: " + json);
#endif
        }

        /// <summary>
        /// Gửi điểm số lên Bảng xếp hạng (Leaderboard).
        /// </summary>
        public void SubmitScore(int score)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_SubmitScore(score);
#else
            Debug.Log("[WGAME Editor] SubmitScore: " + score);
#endif
        }

        /// <summary>
        /// Kiểm tra người chơi có sở hữu vật phẩm đã đổi từ Cửa hàng WGAME hay không.
        /// </summary>
        public bool HasItem(string itemCode)
        {
            if (CurrentPlayer?.inventory == null) return false;
            foreach (var item in CurrentPlayer.inventory)
            {
                if (item.code == itemCode && item.quantity > 0) return true;
            }
            return false;
        }

        /// <summary>
        /// Cộng điểm W-Points vào tài khoản người chơi (tối đa 100 điểm/lần, có trần ngày ở server).
        /// </summary>
        public void EarnPoints(int amount, string reason = "Thưởng trong game")
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_EarnPoints(amount, reason);
#else
            Debug.Log($"[WGAME Editor] EarnPoints: +{amount} ({reason})");
#endif
        }

        /// <summary>
        /// Tiêu hao 1 vật phẩm từ Kho đồ chung của người chơi.
        /// </summary>
        public void ConsumeItem(string itemCode)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WGAME_ConsumeItem(itemCode);
#else
            Debug.Log($"[WGAME Editor] ConsumeItem: {itemCode}");
#endif
        }

        // --- Callbacks được gọi từ WebGLBridge.jslib ---
        public void OnPlayerInitialized(string json)
        {
            try
            {
                CurrentPlayer = JsonUtility.FromJson<PlayerInfo>(json) ?? new PlayerInfo();
            }
            catch
            {
                CurrentPlayer = new PlayerInfo();
            }
            PlayerInitialized?.Invoke(CurrentPlayer);
            LoadCloudSave();
        }

        public void OnCloudDataLoaded(string json)
        {
            CloudDataLoaded?.Invoke(json ?? "");
        }
    }
}

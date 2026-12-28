# Unity WebGL Bridge SDK cho WGAME Portal

Bộ 2 file trong thư mục này giúp game Unity WebGL của bạn kết nối trực tiếp với **Bảng xếp hạng (Leaderboard)** và **Cloud Save** của trang web WGAME.

## Cách cài đặt trong Unity

1. Copy `WebGLBridge.jslib` vào thư mục:
   `Assets/Plugins/WebGL/WebGLBridge.jslib`
2. Copy `WebGLBridge.cs` vào thư mục:
   `Assets/Scripts/WebGLBridge.cs`
3. Tạo một GameObject trống tên `WGameBridge` ở Scene đầu tiên và gắn component `WebGLBridge`.

## Cách sử dụng trong code C# của game

```csharp
using UnityEngine;
using WGame;

[System.Serializable]
public class MySaveData
{
    public int level = 1;
    public int coins = 0;
}

public class GameManager : MonoBehaviour
{
    void Start()
    {
        WebGLBridge.Instance.CloudDataLoaded += (json) =>
        {
            if (!string.IsNullOrEmpty(json))
            {
                var save = JsonUtility.FromJson<MySaveData>(json);
                Debug.Log($"Loaded Level {save.level}, Coins {save.coins}");
            }
        };
    }

    public void OnGameOver(int finalScore, MySaveData save)
    {
        WebGLBridge.Instance.SubmitScore(finalScore);
        WebGLBridge.Instance.SaveCloudData(save);
    }
}
```

## Lưu ý khi Build WebGL từ Unity
* Vào **Build Settings → WebGL → Player Settings → Publishing Settings**:
  * **Compression Format:** Chọn `Brotli` hoặc `Gzip` đều được (WGAME tự gắn đúng `Content-Encoding` khi upload).
  * Nén toàn bộ thư mục xuất ra (chứa `index.html`, `Build/`, `TemplateData/`) thành 1 file `.zip` (< 100MB) rồi upload tại `/admin/games/new`.

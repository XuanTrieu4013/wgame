mergeInto(LibraryManager.library, {
  WGAME_InitBridge: function (gameObjectNamePtr) {
    var goName = UTF8ToString(gameObjectNamePtr);
    if (window.__wgameBridgeBound) return;
    window.__wgameBridgeBound = true;

    window.addEventListener("message", function (event) {
      var msg = event.data;
      if (!msg || typeof msg !== "object" || msg.source !== "WGAME_HOST") return;

      if (typeof unityInstance === "undefined" && typeof SendMessage === "undefined") {
        return;
      }

      var send = function (method, payloadStr) {
        if (typeof SendMessage === "function") {
          SendMessage(goName, method, payloadStr);
        } else if (typeof unityInstance !== "undefined" && unityInstance.SendMessage) {
          unityInstance.SendMessage(goName, method, payloadStr);
        }
      };

      if (msg.type === "INIT_PLAYER") {
        send("OnPlayerInitialized", JSON.stringify(msg.payload || { isGuest: true }));
      } else if (msg.type === "CLOUD_DATA_LOADED") {
        send("OnCloudDataLoaded", msg.payload ? JSON.stringify(msg.payload) : "");
      } else if (msg.type === "POINTS_UPDATED") {
        send("OnPointsUpdated", JSON.stringify(msg.payload || {}));
      } else if (msg.type === "ITEM_CONSUMED") {
        send("OnItemConsumed", JSON.stringify(msg.payload || {}));
      }
    });

    window.parent.postMessage({ source: "WGAME_UNITY", type: "GAME_READY", payload: {} }, "*");
  },

  WGAME_RequestCloudSave: function () {
    window.parent.postMessage({ source: "WGAME_UNITY", type: "LOAD_CLOUD_DATA" }, "*");
  },

  WGAME_SaveCloudData: function (jsonPtr) {
    var jsonStr = UTF8ToString(jsonPtr);
    try {
      var parsed = JSON.parse(jsonStr);
      window.parent.postMessage(
        { source: "WGAME_UNITY", type: "SAVE_CLOUD_DATA", payload: parsed },
        "*"
      );
    } catch (e) {
      console.error("[WGAME] Invalid Cloud Save JSON:", e);
    }
  },

  WGAME_SubmitScore: function (score) {
    window.parent.postMessage(
      { source: "WGAME_UNITY", type: "SUBMIT_SCORE", payload: { score: score } },
      "*"
    );
  },

  WGAME_EarnPoints: function (amount, reasonPtr) {
    var reason = UTF8ToString(reasonPtr);
    window.parent.postMessage(
      { source: "WGAME_UNITY", type: "EARN_POINTS", payload: { amount: amount, reason: reason } },
      "*"
    );
  },

  WGAME_ConsumeItem: function (itemCodePtr) {
    var itemCode = UTF8ToString(itemCodePtr);
    window.parent.postMessage(
      { source: "WGAME_UNITY", type: "CONSUME_ITEM", payload: { itemCode: itemCode } },
      "*"
    );
  }
});

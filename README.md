# 《叫雞》

廟街第一身恐怖遊戲。喺檔口後面望住舖頭，自動向右橫行，睇唔到前面有乜，按住畫面、空白鍵或者手掣任何掣就合眼。行到天后廟，雞叫天光就過關。

- 試玩：雙擊上一層嘅 `Play-叫雞.bat`，會開 http://127.0.0.1:3533
- 公開版：https://howdragonborn.github.io/temple-street-chicken/ （GitHub `HowDragonborn/temple-street-chicken`）
- 更新公開版：成個資料夾係靜態網頁，抄入上面個 repo 再 push（`server.mjs`、`tools/` 唔使上載）
- 街景 `src/world.js`，角色同雞 `src/cast.js`，生死判定同節奏 `src/main.js`（頂部 tuning），電筒 `src/torch.js`（檔口後面冇街燈，淨係電筒照到先見到），聲音 `src/audio.js`
- 街坊用返 `railway-market/src/voxelRig.js` 嘅原裝方塊人。配音由 `tools/gen_voices.py` 整，其餘聲音即場合成
- 恐怖配樂（2026-12-28 由 OpenGameArt 下載，作者頁都標示 CC0，可以公開用，唔使署名）：
  - 行街 `assets/music/walk.mp3`：[Lost in a bad place](https://opengameart.org/content/lost-in-a-bad-place-horror-ambience-loop)（congusbongus）疊 [4 music box tracks](https://opengameart.org/content/4-music-box-tracks) 嘅 spooky waltz（Aureolus_Omicron），音樂盒減慢兩成
  - 有嘢埋身 `assets/music/near.mp3`：[Eyes in the Shadows](https://opengameart.org/content/eyes-in-the-shadows)（Tsorthan Grove），削走高音，留位俾腳步同呼吸聲
  - 接駁循環：`tools/bake_music.py`
- 名：開始畫面可以填，最多 10 個字，只存喺玩家自己個瀏覽器。會出現喺結果、抄低嘅成績，同合眼嗰陣嚇佢
- 人數：開始畫面顯示幾多人玩過。公開版每個瀏覽器第一次撳開始計一次，用 [Abacus](https://v2.jasoncameron.dev/abacus/) 免費計數，唔會傳個名或者成績。服務壞咗就收起，照玩到
- 過關結局：天光，紗奈、柚希、小莉、水月、PALE 行埋嚟搵主角，講完眨一眨眼就見到連野比六個人企埋一齊，再眨眼就去咗大牌檔圍枱食早餐（`src/breakfast.js`）。`src/friends.js` 同 `src/xiaoli.js` 逐件跟《人生就是飛天御劍流》`VoxelCitizen.cpp`、`Act4CastAppearance.cpp` 嘅原裝模型，唔好喺度改樣。每撳一下跳過一段
- 時間：全程最多 240 秒（`LIMIT`）
- 判定：現形之後望太耐會死；合咗眼，佢未走就開眼會死。音樂盒同街市聲返嚟先係安全。連續合眼 9 秒會撞到檔口，被迫開眼
- `?qa=1` 會開測試用嘅 `window.__jiu`

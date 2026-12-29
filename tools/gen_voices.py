"""Cantonese voice lines (edge-tts), same method as rice-grab-horror/tools/gen_voices.py."""
import asyncio
from pathlib import Path
import edge_tts

OUT = Path(__file__).resolve().parent.parent / "assets" / "voices"
M, F, G = "zh-HK-WanLungNeural", "zh-HK-HiuMaanNeural", "zh-HK-HiuGaaiNeural"
CLIPS = [
    ("lady_1", G, "-6%", "+0Hz", "靚仔，買隻雞返屋企吖？"),
    ("lady_2", G, "-6%", "+0Hz", "呢隻燈籠雞，送畀你。"),
    ("fortune", M, "-4%", "-6Hz", "後生仔，你印堂發黑喎！"),
    ("vendor_1", M, "+12%", "+0Hz", "埋嚟睇埋嚟揀，樣樣十蚊！"),
    ("vendor_2", F, "+12%", "+0Hz", "煲仔飯，幾多位呀？"),
    ("vendor_3", M, "+8%", "+0Hz", "喂，行路睇路呀！"),
    ("lie_1", G, "-14%", "-6Hz", "佢走咗喇，開眼啦。"),
    ("lie_2", M, "-16%", "-10Hz", "得喇，冇嘢喇，你望吓。"),
    ("lie_3", F, "-20%", "-10Hz", "做乜唔望我呀？"),
    ("skin_bait", G, "-12%", "-2Hz", "靚仔，過嚟睇真啲。"),
    ("fake_bait", M, "-20%", "-8Hz", "食咗飯未呀？食咗飯未呀？"),
    # the ending: same voice settings as the story game's cast
    ("end_sana", F, "-9%", "+10Hz", "搵到你喇，成晚去咗邊呀？"),
    ("end_yuzuki", G, "+8%", "+7Hz", "行咗成晚，肚餓未呀？"),
    ("end_mizuki", F, "+0%", "-5Hz", "我一早推理到，你會喺天后廟。"),
    ("end_pale", G, "-1%", "+20Hz", "阿哥，天光喇，一齊去食早餐啦。"),
    ("end_xiaoli", G, "+0%", "+7Hz", "下次出街，記得帶埋電話呀。"),
]

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, voice, rate, pitch, text in CLIPS:
        p = OUT / f"{key}.mp3"
        if p.exists() and p.stat().st_size > 2048:
            continue
        for attempt in range(6):
            try:
                await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(p))
                break
            except edge_tts.exceptions.NoAudioReceived:
                p.unlink(missing_ok=True)
                await asyncio.sleep(2 + attempt * 2)
        assert p.exists() and p.stat().st_size > 2048, key
        print(key, p.stat().st_size, flush=True)
        await asyncio.sleep(0.6)

asyncio.run(main())

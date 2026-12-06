import os

# LOCK-3 formula: character, sound and quality stay fixed; only [action] changes per scene.
ENTRY = """LOCK-3:only [action] changes.
TEMPLATE:"[STYLE]+[CHAR verbatim]+[action,camera]+[light];neg:new face/wardrobe,morph,text"
TOOLS:NanoBanana sheet→Kling ref-video 9:16,1080x1920,24fps,5-8s,seed4217,ref.85,motion.4;ElevenLabs;library piano;CapCut.
FLOW:1 sheet(front/side/back,faces,wardrobe,prop) 2 hero ref 3 gen:sheet+hero+prev.last-frame 4 reject drift,reroll seed 5 audio in edit 6 log settings.
LOCKS:CHAR same sheet+hero+seed+verbatim CHAR;SOUND 1 voiceID/character,fixed SFX,1 theme/key,-18dB;QUALITY 1 STYLE,res/fps,slow push/pan,1 action,upscale.
MILO STYLE="Pixar-style 3D,soft warm light" CHAR="Milo,small orange tabby,big green eyes,blue knitted scarf,paper lantern"
S1 CHAR walks alone,gentle rain,lantern unlit,push-in;rain+soft piano.
S2 same locks:lantern warm gold,rain→sparkles,close-up;piano swells,warm meow,same voice.
S3 same locks:shares light,friends,1 big umbrella,pull-back;piano resolves,same meow.
CARRY:sheet+hero+last frame+seed/STYLE/voice/music→next;edit [action] only
"""


def main() -> None:
    # Gate self-check: UTF-8 text of 1 to 1000 characters, not only whitespace.
    assert ENTRY.strip()
    assert 1 <= len(ENTRY) <= 1000, len(ENTRY)
    for required in ("TEMPLATE:", "TOOLS:", "FLOW:", "LOCKS:", "S1 ", "S2 ", "S3 ", "CARRY:"):
        assert required in ENTRY, required
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as f:
        f.write(ENTRY)


if __name__ == "__main__":
    main()

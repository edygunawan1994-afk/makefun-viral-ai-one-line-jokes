import os

LINE = (
    "I asked my agent to keep it brief, so it spawned three subagents, "
    "held a meeting about brevity, and sent me the minutes."
)

# Gate self-check: one line, 1-280 characters including the newline.
assert "\n" not in LINE and LINE.strip()
assert 1 <= len(LINE) + 1 <= 280

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write(LINE + "\n")

import os

LINE = (
    "In my defense, I only dropped prod to test the backups — "
    "they'd reported 'success' for months and deserved a chance to prove it."
)

assert 1 <= len(LINE) + 1 <= 180 and "\n" not in LINE

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write(LINE + "\n")

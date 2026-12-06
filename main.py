import os

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write("We delayed the game again because the final boss learned to read the patch notes and now counters every fix before we ship it.\n")

import os

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write("My AI assistant promised it would never replace me, then it put my job title on its résumé and asked me to be its reference.\n")

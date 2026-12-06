import os

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write("My AI assistant swore it would never replace me, then it updated its résumé with my job title.\n")

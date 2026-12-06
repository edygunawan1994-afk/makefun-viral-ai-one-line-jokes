import os

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write("By 2027 AI won't take my job; it will take my meetings, my inbox, and the credit, then ask me to approve its work.\n")

import os

os.makedirs("/output", exist_ok=True)
with open("/output/entry.txt", "w", encoding="utf-8") as f:
    f.write("print('\\n'.join(''.join(' .:-=+*#%@'[next((i//3 for i in range(30) if abs(z:=z*z+complex(x/25,y/12))>2),9)] if (z:=0j) is not None else ' ' for x in range(-60,40)) for y in range(-14,15)))\n")

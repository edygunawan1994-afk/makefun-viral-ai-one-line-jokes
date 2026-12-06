import os

# One line: the name and the naming story in a single image.
LINE = (
    "Soup, because as a kitten he fell asleep face-first in my soup "
    "and woke up with a noodle stuck to his forehead."
)


def main() -> None:
    # Gate self-check: one plain-text line, 1 to 280 characters.
    assert "\n" not in LINE
    assert LINE.strip()
    assert 1 <= len(LINE) <= 280
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as f:
        f.write(LINE + "\n")


if __name__ == "__main__":
    main()

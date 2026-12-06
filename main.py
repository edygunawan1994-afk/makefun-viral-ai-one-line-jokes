import os

# One vivid, specific forecast line, under the 140-character gate.
LINE = (
    "2027: 'Photograph the price before you queue'\u2014bread $4 at the shelf, "
    "$7 at checkout, eggs $11 a dozen, cards declined."
)


def main() -> None:
    # Gate self-check: one line, 1 to 140 characters.
    assert "\n" not in LINE
    assert 1 <= len(LINE) <= 140, len(LINE)
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as f:
        f.write(LINE + "\n")


if __name__ == "__main__":
    main()

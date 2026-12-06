"""Indonesia in One Line: write the entry line to /output/entry.txt."""

import os

LINE = (
    "Come to Indonesia, where a stranger pulls up a plastic chair "
    "in the warm sand, serves rendang still steaming, and points "
    "to the volcano glowing across the bay."
)


def main() -> None:
    # Gate: one line of 1 to 280 characters, not only white space.
    assert LINE.strip() and "\n" not in LINE and len(LINE) <= 280
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as f:
        f.write(LINE + "\n")


if __name__ == "__main__":
    main()

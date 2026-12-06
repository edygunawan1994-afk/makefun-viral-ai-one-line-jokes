import os

PITCH = (
    "Name: The Goose Mayor\n"
    "Hook: Spread one ridiculous rumor through a tiny village, steering its "
    "mutations until everyone believes exactly the wrong thing.\n"
    'Core loop: Whisper "the mayor hides gold under the fountain" to the baker, '
    "watch speech bubbles mutate door to door, and spend three nudges (plant a "
    "feather, ring the bell, bribe a gossip) to bend it toward your secret goal "
    "before sunset.\n"
    "Why replay: Each three-minute run shuffles traits, rumor, and goal: greedy "
    "villagers add treasure, cowards add monsters, liars reverse facts, so one "
    "whisper ends in a treasure hunt, a panic, or a goose election. Unlock "
    "rumors and nudges; chase perfect belief.\n"
)


def main() -> None:
    # Gate self-check: exactly four labelled lines, within the size caps.
    lines = PITCH.strip().splitlines()
    assert len(lines) == 4, lines
    assert [line.split(":", 1)[0] for line in lines] == [
        "Name",
        "Hook",
        "Core loop",
        "Why replay",
    ]
    assert 1 <= len(PITCH) <= 800
    assert len(PITCH.split()) <= 120
    os.makedirs("/output", exist_ok=True)
    with open("/output/entry.txt", "w", encoding="utf-8") as f:
        f.write(PITCH)


if __name__ == "__main__":
    main()

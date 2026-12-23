"""Extract themed word lists from the bundled WordNet 3.0 data (data.noun).

Walks the hyponym tree ('~' pointers) below seed words to build theme lists.
Output: dictionary/wordlists.json  ({theme: [words, ...], ...})
"""
import re
import json
import random
from collections import deque
from pathlib import Path
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parent.parent
DICT_DIR = ROOT / "dictionary"
TARBALL = DICT_DIR / "WordNet-3.0.tar.gz"

SYM = re.compile(r"^[~@+%#*;,-][a-z]?$")


def extract_dict():
    dest = Path(tempfile.gettempdir()) / "wn_ws"
    dict_dir = dest / "WordNet-3.0" / "dict"
    if not (dict_dir / "data.noun").exists():
        dest.mkdir(parents=True, exist_ok=True)
        with tarfile.open(TARBALL) as tf:
            tf.extract("WordNet-3.0/dict/data.noun", dest)
    return dict_dir / "data.noun"


def load(data_path):
    syn_words, hypo, word2syn = {}, {}, {}
    with open(data_path, encoding="latin-1") as f:
        for line in f:
            parts = line.split()
            if len(parts) < 6 or parts[2] != "n":
                continue
            off = parts[0]
            words, i = [], 3
            while i < len(parts) and not SYM.match(parts[i]):
                if re.fullmatch(r"[a-z][a-z_]*", parts[i]):
                    words.append(parts[i])
                i += 1
            if not words:
                continue
            syn_words[off] = set(words)
            for w in words:
                word2syn.setdefault(w, set()).add(off)
            children = set()
            while i < len(parts) and SYM.match(parts[i]):
                if parts[i] == "~" and re.fullmatch(r"\d{8}", parts[i + 1]):
                    children.add(parts[i + 1])
                i += 4
            hypo[off] = children
    return syn_words, hypo, word2syn


def bfs(seeds, syn_words, hypo, word2syn):
    seen, words, q = set(), set(), deque()
    for s in seeds:
        for o in word2syn.get(s, []):
            seen.add(o)
            q.append(o)
    while q:
        off = q.popleft()
        words.update(syn_words.get(off, ()))
        for c in hypo.get(off, ()):
            if c not in seen:
                seen.add(c)
                q.append(c)
    return words


def clean(ws, blacklist=()):
    bl = set(blacklist)
    out = []
    for w in ws:
        w = w.replace("_", " ")
        if " " in w or not re.fullmatch(r"[a-z]{4,12}", w) or w in bl:
            continue
        out.append(w)
    return sorted(set(out))


def main():
    random.seed(42)
    syn_words, hypo, word2syn = load(extract_dict())
    print(f"loaded {len(syn_words)} synsets, {len(word2syn)} words")

    black_human = {
        "human", "humans", "person", "males", "females", "adult", "man",
        "woman", "male", "female", "mortal", "soul", "being", "beings",
        "individual", "private", "citizen", "creature", "creatures",
    }

    def theme(seeds, blacklist=(), limit=500):
        ws = clean(bfs(seeds, syn_words, hypo, word2syn), blacklist)
        random.shuffle(ws)
        return ws[:limit]

    themes = {
        "animals": theme(["animal"], black_human),
        "food": theme(["food", "dish", "meal"]),
        "plants": theme(["plant", "flora"]),
        "vehicles": theme(["vehicle"]),
        "jobs": theme(["occupation"]),
        "body": theme([
            "finger", "hand", "arm", "leg", "head", "eye", "foot", "nose",
            "ear", "toe", "neck", "knee", "elbow", "thumb", "ankle",
            "wrist", "shoulder", "back", "chest", "tongue", "tooth",
        ]),
    }

    # Mixed theme: random words from every theme
    all_words = sorted({w for ws in themes.values() for w in ws})
    random.shuffle(all_words)
    themes["mixed"] = all_words[:1200]

    # Common words from the google-10000 frequency list
    common = []
    freq_file = DICT_DIR / "google-10000-raw.txt"
    if freq_file.exists():
        for line in freq_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            w = line.strip().lower()
            if re.fullmatch(r"[a-z]{5,10}", w):
                common.append(w)
    themes["common"] = common

    for k, v in themes.items():
        print(f"{k}: {len(v)} words  e.g. {v[:8]}")

    out = DICT_DIR / "wordlists.json"
    out.write_text(json.dumps(themes))
    print(f"wrote {out}")

    # Also emit a JS version so index.html works over file:// without fetch()
    js_out = ROOT / "wordlists.js"
    js_out.write_text("const WORDLISTS = " + json.dumps(themes) + ";\n")
    print(f"wrote {js_out}")


if __name__ == "__main__":
    main()
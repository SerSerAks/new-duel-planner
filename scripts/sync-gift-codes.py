"""Refresh the public LastAsylum.gg gift code feed for the NEW guides."""

import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

SOURCE = "https://lastasylum.gg/en/codes"
FEED = Path(__file__).resolve().parents[1] / "guides/gift-code-feed.json"
CODE = re.compile(r"[A-Za-z0-9]{3,32}")


class GiftCodeParser(HTMLParser):
    """Read the visible code list between its working and expired headings."""

    def __init__(self):
        super().__init__()
        self.working = False
        self.finished = False
        self.field = None
        self.parts = []
        self.codes = []

    def handle_starttag(self, tag, attrs):
        if self.finished:
            return
        if tag == "h2" or (self.working and tag == "summary"):
            self.field = tag
            self.parts = []
        if self.working and tag == "code":
            classes = (dict(attrs).get("class") or "").split()
            if "code-key" in classes:
                self.field = tag
                self.parts = []

    def handle_data(self, data):
        if self.field is not None:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if self.field != tag:
            return
        value = "".join(self.parts).strip()
        self.field = None
        if tag == "h2":
            self.working = value == "Working codes"
        elif tag == "summary":
            self.finished = value.startswith("Expired codes")
        elif tag == "code":
            if not CODE.fullmatch(value):
                raise ValueError("Unexpected gift code format")
            self.codes.append(value)


def parse_working_codes(html):
    parser = GiftCodeParser()
    parser.feed(html)
    parser.close()
    if not parser.finished or not parser.codes:
        raise ValueError("Could not verify the source list. The existing feed was retained.")
    return list(dict.fromkeys(parser.codes))


def main():
    request = Request(SOURCE, headers={"User-Agent": "NEW Alliance gift code feed"})
    with urlopen(request, timeout=25) as response:
        html = response.read(2_000_001)
    if len(html) > 2_000_000:
        raise ValueError("Gift code source exceeds the response limit")
    codes = parse_working_codes(html.decode("utf-8"))
    content = json.dumps({"codes": codes}, indent=2) + "\n"
    if not FEED.exists() or FEED.read_text(encoding="utf-8") != content:
        FEED.write_text(content, encoding="utf-8")
    print(f"Found {len(codes)} working codes in the source.")


if __name__ == "__main__":
    main()

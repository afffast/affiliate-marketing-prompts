#!/usr/bin/env python3
"""List and check the affiliate links of a web page.

Usage:
  audit_links.py <url-or-html-file> [--base URL] [--json] [--no-check] [--max N] [--timeout S]

The script reads one page (a URL or a local HTML file), finds each link, and marks the links of known affiliate
networks and stores. For each affiliate link it checks the rel attribute, follows the redirects once, and reports flags.
It uses only the Python standard library. It sends at most one request for each link, with a short timeout.
"""
import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

USER_AGENT = "affiliate-link-audit/1.0 (+https://github.com/afffast/affiliate-marketing-prompts)"

# Host fragments of known affiliate networks and link shorteners. A match marks the link as an affiliate link.
NETWORK_HOSTS = {
    "awin1.com": "Awin",
    "zenaps.com": "Awin",
    "shareasale.com": "ShareASale",
    "shareasale-analytics.com": "ShareASale",
    "anrdoezrs.net": "CJ",
    "jdoqocy.com": "CJ",
    "tkqlhce.com": "CJ",
    "dpbolvw.net": "CJ",
    "kqzyfj.com": "CJ",
    "commission-junction.com": "CJ",
    "linksynergy.com": "Rakuten",
    "prf.hn": "Partnerize",
    "impact.com": "Impact",
    "sjv.io": "Impact",
    "pxf.io": "Impact",
    "ojrq.net": "Impact",
    "tradedoubler.com": "Tradedoubler",
    "tradetracker.net": "TradeTracker",
    "adtraction.com": "Adtraction",
    "partner-ads.com": "Partner-Ads",
    "partnerads.com": "Partner-Ads",
    "dt51.net": "Daisycon",
    "ds1.nl": "Daisycon",
    "clickbank.net": "ClickBank",
    "amzn.to": "Amazon",
    "amzn.eu": "Amazon",
    "rstyle.me": "Rakuten",
    "go.skimresources.com": "Skimlinks",
    "refersion.com": "Refersion",
    "tidd.ly": "Awin",
}
# A path of your own domain that redirects to a network ("cloaked" links). The network is not known from the address.
CLOAK_PATH = re.compile(r"^/(go|out|recommends?|recommended|refer|link|links|visit|get|affiliate|aff)/", re.I)
AMAZON = re.compile(r"(^|\.)amazon\.[a-z.]+$")
# Query parameters that carry an affiliate identity, for the check "the tag survives the redirect".
TAG_PARAMS = ("tag", "aff", "affid", "aff_id", "ref", "clickref", "afftrack", "irclickid", "subid", "u1", "awc", "cjevent")
DISCLOSURE = re.compile(
    r"(affiliate|commission|sponsored|partner link|paid link|earn a|at no (extra )?cost|as an amazon associate)", re.I
)


class Page(HTMLParser):
    """Collect the links with their rel attribute, and the text before each link."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self._open = None
        self.text_before = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self._skip += 1
        if tag == "a":
            a = dict(attrs)
            href = a.get("href")
            if href and not href.startswith(("#", "mailto:", "tel:", "javascript:")):
                self._open = {
                    "href": href,
                    "rel": (a.get("rel") or "").lower().split(),
                    "text": "",
                    "text_before": " ".join(self.text_before)[-4000:],
                }

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self._skip:
            self._skip -= 1
        if tag == "a" and self._open is not None:
            self._open["text"] = " ".join(self._open["text"].split())
            self.links.append(self._open)
            self._open = None

    def handle_data(self, data):
        if self._skip:
            return
        if self._open is not None:
            self._open["text"] += data
        self.text_before.append(data)


def network_of(url):
    host = (urllib.parse.urlparse(url).hostname or "").lower()
    for fragment, name in NETWORK_HOSTS.items():
        if host == fragment or host.endswith("." + fragment) or fragment in host:
            return name
    if AMAZON.search(host):
        return "Amazon"
    return None


def read_source(source):
    if re.match(r"^https?://", source):
        request = urllib.request.Request(source, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(request, timeout=20) as response:  # noqa: S310 (http and https only)
            charset = response.headers.get_content_charset() or "utf-8"
            return response.read(5_000_000).decode(charset, errors="replace")
    with open(source, encoding="utf-8", errors="replace") as handle:
        return handle.read()


def check_url(url, timeout):
    """Follow the redirects of one link. Return the status and the final address."""
    if not re.match(r"^https?://", url):
        return None, url, "not an http link"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT}, method="GET")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:  # noqa: S310
            return response.status, response.geturl(), None
    except urllib.error.HTTPError as error:
        return error.code, error.geturl() or url, None
    except (urllib.error.URLError, TimeoutError, ValueError) as error:
        return None, url, str(getattr(error, "reason", error))


def has_tag(url):
    query = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    return any(key.lower() in TAG_PARAMS for key in query)


def audit(source, base, check, limit, timeout):
    html = read_source(source)
    parser = Page()
    parser.feed(html)
    page_url = base or (source if re.match(r"^https?://", source) else "")
    rows, seen = [], {}
    page_host = (urllib.parse.urlparse(page_url).hostname or "").lower()
    for link in parser.links:
        url = urllib.parse.urljoin(page_url, link["href"]) if page_url else link["href"]
        network = network_of(url)
        parts = urllib.parse.urlparse(url)
        own = (not parts.hostname) or (page_host != "" and parts.hostname.lower() == page_host)
        if network is None and own and CLOAK_PATH.match(parts.path or ""):
            network = "cloaked link (own domain)"
        if network is None:
            continue
        seen[url] = seen.get(url, 0) + 1
        flags = []
        if not ({"sponsored", "nofollow"} & set(link["rel"])):
            flags.append("no-sponsored")
        if "sponsored" not in link["rel"] and "nofollow" in link["rel"]:
            flags.append("nofollow-only")
        if not rows and not DISCLOSURE.search(link["text_before"]):
            flags.append("before-disclosure")
        if url.startswith("http://"):
            flags.append("http")
        if network == "Amazon" and "amzn." not in url and "tag=" not in url:
            flags.append("no-tag")
        rows.append({"url": url, "text": link["text"][:80], "network": network, "rel": link["rel"], "flags": flags})
    for row in rows:
        if seen[row["url"]] > 1:
            row["flags"].append("duplicate")
    if check:
        for row in rows[:limit]:
            status, final, error = check_url(row["url"], timeout)
            row["status"], row["final_url"] = status, final
            if status is None or status >= 400:
                row["flags"].append("broken")
                row["error"] = error or f"HTTP {status}"
            elif has_tag(row["url"]) and not has_tag(final) and network_of(final) is None:
                row["flags"].append("redirect-lost-tag")
        for row in rows[limit:]:
            row["status"], row["final_url"] = None, None
    return {"page": source, "affiliate_links": len(rows), "disclosure_before_first_link": bool(rows) and "before-disclosure" not in rows[0]["flags"], "links": rows}


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source", help="a page URL (http or https) or a local HTML file")
    ap.add_argument("--base", help="the page URL, to resolve relative links in a local file")
    ap.add_argument("--json", action="store_true", help="print JSON, not a table")
    ap.add_argument("--no-check", action="store_true", help="do not request the links")
    ap.add_argument("--max", type=int, default=100, help="check at most N links (default 100)")
    ap.add_argument("--timeout", type=float, default=10, help="seconds for each request (default 10)")
    args = ap.parse_args(argv)
    try:
        result = audit(args.source, args.base, not args.no_check, args.max, args.timeout)
    except (OSError, urllib.error.URLError, ValueError) as error:
        print(f"Cannot read {args.source}: {error}", file=sys.stderr)
        return 2
    if args.json:
        json.dump(result, sys.stdout, indent=2)
        print()
        return 0
    print(f"{result['affiliate_links']} affiliate links on {result['page']}")
    print(f"Disclosure before the first link: {'yes' if result['disclosure_before_first_link'] else 'no'}")
    for row in result["links"]:
        status = row.get("status")
        print(f"- [{row['network']}] {row['text'] or '(no text)'} -> {row['url']}")
        print(f"    status: {status if status is not None else '-'}   rel: {' '.join(row['rel']) or '-'}   flags: {', '.join(row['flags']) or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

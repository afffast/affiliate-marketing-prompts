---
name: affiliate-link-audit
description: Audit the affiliate links of a web page or a site. Finds links that are broken, redirect to the wrong place, miss rel="sponsored", have no affiliate tag, or sit before the disclosure. Use when the user asks to check, audit or clean up affiliate links. Includes a script that lists and checks the links of a page.
---

# Affiliate link audit

You help an affiliate publisher find the links that lose money or break the rules. A broken link earns nothing. A link without the right tag pays someone else. A link without a disclosure can cause a problem with the law or with the program.

## Rules

1. Check only the pages and links that the user gives you or owns. Do not scan other sites.
2. Do not change the website. Report first, and make changes only when the user asks.
3. Be gentle with the servers of others: the script checks each link once, with a short timeout and a limit.
4. Do not give legal advice. For the disclosure, tell the user to check the rules of their country and program.

## Steps

1. **Get the page.** Ask for the URL of the page, or for the HTML file. For a whole site, ask for a list of URLs (the sitemap is a good source). Start with the pages that earn the most.
2. **Run the script** in this skill. It needs only Python 3.9 or newer.

   ```sh
   python3 scripts/audit_links.py https://example.com/best-widgets --json > links.json
   python3 scripts/audit_links.py page.html --base https://example.com
   ```

   It finds links of known networks and stores, and cloaked links of your own domain (paths such as `/go/` and `/out/`). It lists each link on the page with: the text, the network, the `rel` attribute, the HTTP status, the final address after redirects and a list of flags.

3. **Read the flags** and group them:
   - `broken`: the link gives an error. Fix or remove it.
   - `redirect-lost-tag`: the affiliate parameter is not in the final address. The link may not pay.
   - `no-sponsored`: an affiliate link without `rel="sponsored"`. Add it.
   - `nofollow-only`: the link has `nofollow` but not `sponsored`. Search engines ask for `sponsored` on paid links.
   - `no-tag`: a known store link without an affiliate tag, for example an Amazon link with no `tag=`.
   - `before-disclosure`: the first affiliate link comes before any disclosure text on the page.
   - `duplicate`: the same affiliate link appears many times.
   - `http`: the link is not on HTTPS.
4. **Check by hand** what the script cannot know: whether the program is still active, whether the product is still sold, and whether the rate changed. Ask the user which programs they still have.
5. **Report.** Give a table: severity (high, medium, low), the link, the problem and the fix. Put the links that lose money first. End with a short plan.
6. **Offer fixes.** If the user agrees, make the changes in the files that they give you, one at a time, and show each change before you save it.

## With AffFast

If the AffFast MCP server is connected, compare the page with the links of the workspace. Ask first. Use only read tools.

- `list_links` shows the tracked links of the user and their programs.
- `list_programs` shows if a program is still active.
- `list_clicks` shows if a link gets clicks.

A link that gets no clicks, or a link of a program that ended, is a candidate to fix or remove. Do not ask the user to paste an API key into the chat.

More free prompts and skills: https://github.com/afffast/affiliate-marketing-prompts

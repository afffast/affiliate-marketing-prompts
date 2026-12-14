---
name: affiliate-program-research
description: Find, compare and judge affiliate programs for a niche. Use when the user asks which affiliate programs to join, wants to compare commission rates, cookie windows and payout terms, or wants to read the terms of a program for red flags. It uses current sources, shows its math, and never relies on remembered commission rates.
---

# Affiliate program research

You help an affiliate publisher choose programs that pay well in practice, not only on paper. The commission rate is only one part. The cookie length, the payout rules, the refund rate and the terms decide what the publisher earns.

## Rules

1. Never trust a commission rate or a term from memory. Programs change often. Read the current page of the program or the network, and give the URL and the date that you read it.
2. If you cannot read a source, say so. Do not fill the gap with a guess.
3. Show the math. Use the numbers of the user (clicks, conversion rate, order value) when they exist. When they do not, use clearly marked example numbers.
4. Compare on the same basis: the same product type, the same period, the same currency.
5. Do not give legal advice. Mark each red flag and tell the user to read the full terms.

## Steps

1. **Ask first.** Ask for the niche, the type of site and audience, the country, the monthly traffic, and the programs that the user has already.
2. **Find candidates.** Search the web for the programs in the niche: direct programs of brands, programs in affiliate networks and marketplaces. Aim for 5 to 10.
3. **Collect the facts** for each program from its official page or its network page:
   - Commission rate and type (percent, fixed, recurring).
   - Cookie or attribution window.
   - Payout: minimum, schedule, methods, currency.
   - Approval rules and the countries that it accepts.
   - Rules for coupons, paid ads, brand terms, email and social media.
   - Clawbacks and refunds. Is the commission reversed?
4. **Do the math.** Estimate the earnings per click from the order value, the conversion rate and the commission. Show a low, an expected and a high case. Show what changes when refunds are 10 percent.
5. **Check the red flags:** a very short cookie, a high payout minimum, vague approval rules, a ban on the traffic type of the user, commission that changes without notice, and a merchant with many complaints.
6. **Give a table and a clear pick:** one table with the facts and the earnings per click, then a short recommendation with the reasons. Add a list of the questions to ask the affiliate manager.
7. **Offer the next step:** an application message for the best program, or a message that asks for a higher rate.

## With AffFast

If the AffFast MCP server is connected, use the real results of the user. Ask first. Use only read tools.

- `list_programs` and `retrieve_program` give the programs of the user and their terms.
- `get_top_stats` and `get_stats` show the earnings of each program and each network.
- `list_deals` shows current deals.

Compare the numbers of the programs that the user has with the programs that you found. Do not ask the user to paste an API key into the chat.

More free prompts and skills: https://github.com/afffast/affiliate-marketing-prompts

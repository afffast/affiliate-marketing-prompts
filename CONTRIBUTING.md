# Contribute to affiliate-marketing-prompts

Thank you for your help. This repository is the master copy of the AffFast prompt library. A pull request that you make here is the real change. The website [afffast.com/ai/prompts](https://afffast.com/ai/prompts) copies the prompts from this repository some minutes after a merge.

## Add a prompt

1. Fork the repository.
2. Make a file `prompts/<category>/<slug>.md`. The category is a folder that exists. The slug is the file name: lowercase words with hyphens, for example `honest-product-review`.
3. Write the front matter and the prompt:

   ```markdown
   ---
   title: "Honest product review"
   description: "Write a first-hand review that earns trust: real use, real pros and cons, and a clear verdict."
   order: 1
   ---

   Help me write an honest review of a product that I have used. Ask me for the product, ...
   ```

   | Key           | Rule                                                                       |
   | ------------- | -------------------------------------------------------------------------- |
   | `title`       | Required. 70 characters at most.                                           |
   | `description` | Required for prompts for any AI app. One sentence, 160 characters at most. |
   | `order`       | Optional. A whole number. A prompt without it comes last in its category.  |

4. Run the checks:

   ```sh
   npm install
   npm run build
   ```

   The command checks your file and updates the list in `README.md`. Commit both.

5. Open a pull request. Fill in the checklist.

## Rules for a prompt

- **It works as it is.** It has no blank to fill in. Do not write `[product]` or `{niche}`. Tell the AI app to ask: "Ask me for the product."
- **It is honest.** The prompt asks for the facts of the user. It never tells the AI app to invent a test, a review, a number or a quote.
- **It has no hype.** No fake urgency, no fake scarcity, no fake reviews, and no claim that cannot be true.
- **It has a disclosure** when it writes content with affiliate links.
- **It is not for spam.** We do not accept prompts that make large amounts of content only to rank, or that copy the work of other people.
- **It is one task.** One prompt does one clear job. A long prompt of 1200 characters or more is probably two prompts.
- **You tested it** in at least one AI app, and the answer was useful. Write the app in the pull request.
- **Plain words.** Short sentences. A reader should understand the prompt in one reading.

## Prompts for AffFast data

The folders `reports`, `pages`, `programs`, `payouts`, `health`, `links` and `docs` hold prompts that use the tools of the AffFast MCP server. They need `tools` in the front matter, and the names must be real. Open an issue before you add one, so that a maintainer can help you.

## Review

A maintainer of AffFast reviews each pull request. We check the rules above, the quality of the answer and the fit with the library. We can ask you for changes, or make small changes ourselves. We do not accept every prompt: a small, good library is better than a large, weak one.

## Skills

A skill is a folder in `skills/` with a `SKILL.md` file. The `name` in the front matter must equal the folder name. A skill must not invent facts, must not change data without the approval of the user, and must name the limits of what it can do. Open an issue first for a new skill.

## License

By sending a contribution, you agree that it is under the license [CC BY 4.0](LICENSE) of this repository. You keep the credit for your work in the Git history.

## Problems

Open an [issue](https://github.com/afffast/affiliate-marketing-prompts/issues/new/choose). To report a security problem, read the [security policy](https://github.com/afffast/.github/blob/main/SECURITY.md). Do not open a public issue for it.

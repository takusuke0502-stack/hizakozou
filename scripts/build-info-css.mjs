// Extract the base rules needed on three static pages. Leave the shared header,
// footer and interactive styles in their separate stylesheets.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = file => readFileSync(file, "utf8");
const html = ["msm.html", "news.html", "privacy.html"].map(read).join("\n");
const classes = new Set([...html.matchAll(/\bclass="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)));
const styles = read("redesign/styles.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^@charset [^;]+;/, "");
// The base file uses flat style rules and media queries. Reject other syntax
// instead of silently stripping unknown definitions.
assert(!/@(?!media\b)/.test(styles), "Unexpected at-rule in base stylesheet");
const groups = styles.replace(/[^{}]+\{[^{}]*\}/g, "");
assert(!groups.replace(/@media[^{]+\{\s*\}/g, "").trim(), "Unexpected nested rules in base stylesheet");
const subset = styles.replace(/([^{}]+)\{([^{}]*)\}/g, (rule, selectors, body) => {
  if (selectors.trim().startsWith("@media")) return rule;
  // Keep a group if any selector can apply. This also keeps element selectors,
  // pseudo-classes, descendant states and media variants in cascade order.
  const used = selectors.split(",").some(selector => {
    const first = selector.trim().match(/^\.([a-zA-Z_][\w-]*)/);
    return !first || classes.has(first[1]);
  });
  return used ? "\n" + selectors.trim() + "{" + body + "}" : "";
}).replace(/@media[^{]*\{\s*\}/g, "").replace(/\n\s*\n/g, "\n");
const output = '@charset "UTF-8";\n/* Generated from styles.css by npm run build:chrome. */\n' + subset.trim() + "\n";
const destination = "redesign/info-pages.css";
if (process.argv.includes("--check")) {
  assert.equal(read(destination).replace(/\r\n/g, "\n") === output.replace(/\r\n/g, "\n"), true, "Run npm run build:chrome");
} else {
  writeFileSync(destination, output);
}

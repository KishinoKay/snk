import * as fs from "fs";
import * as path from "path";
import { getGithubUserContribution } from "@snk/github-user-contribution";
import { createMessageSvg } from "./createMessageSvg";
import { messages } from "./messages";

const [userName, outputDir] = process.argv.slice(2);
const githubToken = process.env.GITHUB_TOKEN;

if (!userName || !outputDir || !githubToken)
  throw new Error(
    "usage: GITHUB_TOKEN=xxx bun generate.ts <github user name> <output directory>",
  );

const main = async () => {
  const cells = await getGithubUserContribution(userName, { githubToken });

  fs.mkdirSync(outputDir, { recursive: true });
  for (const [name, message] of Object.entries(messages)) {
    const filename = path.join(outputDir, `${name}.svg`);
    fs.writeFileSync(filename, createMessageSvg(cells, message));
    console.log(`🖌 ${filename}`);
  }
};

main();

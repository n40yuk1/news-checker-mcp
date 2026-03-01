import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { writeFileSync } from "fs";

async function main() {
  const transport = new StdioClientTransport({ command: "node", args: ["dist/index.js"] });
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(transport);

  let log = "";
  const print = (s) => { log += s + "\n"; };

  const tools = await client.listTools();
  print(`ツール数: ${tools.tools.length}\n`);

  print("━━━ TEST 1: check_news (デフォルト=世界横断, 5件) ━━━");
  const r1 = await client.callTool({ name: "check_news", arguments: { count: 5 } });
  print(r1.content[0].text);

  print("━━━ TEST 2: check_news (tech, 5件) ━━━");
  const r2 = await client.callTool({ name: "check_news", arguments: { category: "tech", count: 5 } });
  print(r2.content[0].text);

  print("━━━ TEST 3: list_categories ━━━");
  const r3 = await client.callTool({ name: "list_categories", arguments: {} });
  print(r3.content[0].text);

  print("━━━ 完了 ━━━");
  writeFileSync("test_result.txt", log, "utf-8");
  console.log("Done");
  await client.close();
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });

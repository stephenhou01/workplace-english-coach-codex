import { createServer } from "node:http";
let response,
  calls = 0,
  last;
export const mock = createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw && JSON.parse(raw);
  if (req.url === "/control") {
    if (body) response = body;
    return res.end(JSON.stringify({ calls, last }));
  }
  calls++;
  last = body;
  if (req.headers.authorization !== "Bearer test-key")
    return res.writeHead(401).end();
  if (body.input?.voice)
    return res.end(JSON.stringify({ output: { audio: { data: "YQ==" } } }));
  if (response === "timeout") return;
  if (response === "500") return res.writeHead(500).end();
  const content =
    typeof response === "string" ? response : JSON.stringify(response);
  res.end(JSON.stringify({ choices: [{ message: { content } }] }));
});

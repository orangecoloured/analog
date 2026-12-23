import type { IncomingMessage, ServerResponse } from "http";
import type { UrlWithParsedQuery } from "url";
import { sendError } from "../api";
import { STATIC_DIR, MIME_TYPES } from "./constants";
import path from "path";
import fs from "fs";

export const staticServer = (parsedUrl: UrlWithParsedQuery, res: ServerResponse<IncomingMessage> & { req: IncomingMessage }) => {
  const pathname = parsedUrl.pathname as string;
  const requestedPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const staticRoot = path.resolve(STATIC_DIR);
  const filePath = path.resolve(staticRoot, requestedPath);

  // rejects paths that resolve outside of the STATIC_DIR
  // bug found by ucsurf
  if (filePath !== staticRoot && !filePath.startsWith(`${staticRoot}${path.sep}`)) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");

    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      fs.readFile(path.join(STATIC_DIR, "index.html"), (indexError, indexData) => {
        if (!indexError) {
          res.writeHead(200, { "Content-Type": "text/html" });
          res.end(indexData);
        } else {
          sendError(res, indexError);
        }
      });
    } else {
      const extension = path.extname(filePath) as keyof typeof MIME_TYPES;

      res.writeHead(200, { "Content-Type": MIME_TYPES[extension] || "application/octet-stream" });
      res.end(data);
    }
  });
}

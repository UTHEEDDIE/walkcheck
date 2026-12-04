import type { ReportPackageTextFile } from './report-package.js';

const portableServer = String.raw`import { spawn } from "node:child_process";
import { createReadStream, realpathSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, dirname, extname, isAbsolute, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

async function main() {
const report = JSON.parse(await readFile(resolve(root, "report.json"), "utf8"));
const sceneRoot = realpathSync(resolve(root, "scene"));
const sourceName = typeof report.source === "string" ? report.source : "";
if (!sourceName || basename(sourceName) !== sourceName) throw new Error("The report has an unsafe source filename.");
const scenePath = realpathSync(resolve(sceneRoot, sourceName));
if (!inside(sceneRoot, scenePath) || !statSync(scenePath).isFile()) throw new Error("The packaged scene is missing.");
const sceneExtension = extname(sourceName).toLowerCase();
if (sceneExtension !== ".glb" && sceneExtension !== ".gltf") throw new Error("The packaged scene format is unsupported.");
const allowedAssets = new Set();
let previewBytes = statSync(scenePath).size;
for (const resource of Array.isArray(report.sourceResources) ? report.sourceResources : []) {
  if (!resource || typeof resource.uri !== "string" || /^(?:data|blob):/i.test(resource.uri) || /^[a-z][a-z\d+.-]*:/i.test(resource.uri) || resource.uri.startsWith("/") || resource.uri.startsWith("//")) continue;
  let name = resource.uri.split(/[?#]/, 1)[0];
  name = decodeURIComponent(name).replace(/\\/g, "/");
  name = posix.normalize(name);
  if (!name || name === "." || name === ".." || name.startsWith("../") || name.startsWith("/")) throw new Error("The report contains an unsafe resource path.");
  const candidate = realpathSync(resolve(sceneRoot, ...name.split("/")));
  if (!inside(sceneRoot, candidate) || !statSync(candidate).isFile()) throw new Error("A packaged scene resource is missing.");
  allowedAssets.add(candidate);
  previewBytes += statSync(candidate).size;
}

function inside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !rel.startsWith(sep) && !isAbsolute(rel));
}

function sendFile(response, filePath, contentType, method) {
  const info = statSync(filePath);
  response.writeHead(200, { "content-type": contentType, "content-length": info.size, "cache-control": "no-store", "x-content-type-options": "nosniff" });
  if (method === "HEAD") return response.end();
  const stream = createReadStream(filePath, { highWaterMark: 256 * 1024 });
  stream.on("error", () => response.destroy());
  response.on("close", () => stream.destroy());
  stream.pipe(response);
}

const server = createServer((request, response) => {
  try {
    const host = String(request.headers.host ?? "").toLowerCase();
    if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host)) {
      response.writeHead(403, { "content-type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname); }
    catch { response.writeHead(400).end("Bad request"); return; }
    if (request.method !== "GET" && request.method !== "HEAD") { response.writeHead(405, { allow: "GET, HEAD" }).end("Method not allowed"); return; }
    if (pathname === "/" || pathname === "/report.html") {
      return sendFile(response, resolve(root, "report.html"), "text/html; charset=utf-8", request.method);
    }
    if (pathname === "/report.json") return sendFile(response, resolve(root, "report.json"), "application/json; charset=utf-8", request.method);
    if (pathname === "/report.md") return sendFile(response, resolve(root, "report.md"), "text/markdown; charset=utf-8", request.method);
    if (pathname === "/__walkcheck/scene.glb" || pathname === "/__walkcheck/scene.gltf") {
      if (pathname !== "/__walkcheck/scene" + sceneExtension) { response.writeHead(404).end("Scene format does not match this report."); return; }
      if (previewBytes > 512 * 1024 * 1024) { response.writeHead(413, { "content-type": "text/plain; charset=utf-8" }).end("The interactive preview limit is 512 MiB. The scene remains included in this package."); return; }
      return sendFile(response, scenePath, sceneExtension === ".gltf" ? "model/gltf+json; charset=utf-8" : "model/gltf-binary", request.method);
    }
    if (pathname.startsWith("/__walkcheck/assets/")) {
      if (previewBytes > 512 * 1024 * 1024) { response.writeHead(413, { "content-type": "text/plain; charset=utf-8" }).end("The interactive preview limit is 512 MiB. The scene remains included in this package."); return; }
      const relativeName = pathname.slice("/__walkcheck/assets/".length).replace(/\\/g, "/");
      const candidate = realpathSync(resolve(sceneRoot, ...relativeName.split("/")));
      if (!inside(sceneRoot, candidate) || !allowedAssets.has(candidate)) { response.writeHead(404).end("Not found"); return; }
      const extension = extname(candidate).toLowerCase();
      const contentType = extension === ".bin" ? "application/octet-stream" : extension === ".png" ? "image/png" : extension === ".jpg" || extension === ".jpeg" ? "image/jpeg" : extension === ".webp" ? "image/webp" : extension === ".ktx2" ? "image/ktx2" : "application/octet-stream";
      return sendFile(response, candidate, contentType, request.method);
    }
    response.writeHead(404).end("Not found");
  } catch {
    if (!response.headersSent) {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end("Report package could not serve this request.");
    } else {
      response.destroy();
    }
  }
});

let idleTimer;
function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => server.close(() => process.exit(0)), 30 * 60 * 1000);
  idleTimer.unref();
}
server.on("request", resetIdleTimer);
server.listen(0, "127.0.0.1", () => {
  resetIdleTimer();
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not start the local report server.");
  const url = "http://127.0.0.1:" + address.port + "/report.html?scene=served&package=1";
  process.stdout.write("Walkcheck report: " + url + "\n");
  if (process.env.WALKCHECK_NO_OPEN !== "1") {
    const child = spawn("cmd.exe", ["/d", "/s", "/c", 'start "" "' + url + '"'], { detached: true, stdio: "ignore", windowsHide: true });
    child.on("error", () => undefined);
    child.unref();
  }
});
}

function reportStartupError(error) {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  import("node:fs/promises").then(({ writeFile }) => writeFile(resolve(root, "open-report-error.txt"), message, "utf8")).catch(() => undefined);
}
main().catch(reportStartupError);`;

const launcherVbs = String.raw`Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptPath = fso.BuildPath(fso.GetParentFolderName(WScript.ScriptFullName), "open-report.mjs")
shell.Run "node.exe """ & scriptPath & """", 0, False`;

const launcherBat = String.raw`@echo off
wscript.exe "%~dp0Open report.vbs"`;

const startHere = `Walkcheck report package

Double-click "Open report.bat". It starts a local viewer and opens the report with the packaged scene and sidecar files. You do not need to select or upload the scene again.

The local viewer listens only on 127.0.0.1 and exits after 30 minutes without requests. Node.js 22.12 or newer must be installed and available on PATH.

The browser preview has a separate 512 MiB limit. Larger scenes remain in the package and in report.json, but cannot be rendered in the browser preview.
`;

export const PORTABLE_REPORT_PACKAGE_FILES: ReportPackageTextFile[] = [
  { archiveName: 'Open report.bat', contents: launcherBat },
  { archiveName: 'Open report.vbs', contents: launcherVbs },
  { archiveName: 'open-report.mjs', contents: portableServer },
  { archiveName: 'START HERE.txt', contents: startHere },
];

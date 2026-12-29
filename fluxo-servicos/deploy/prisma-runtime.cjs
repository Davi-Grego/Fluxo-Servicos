// Copy the locked Prisma CLI dependency graph, rather than the frontend toolchain.
const fs = require("node:fs");
const path = require("node:path");

const workspace = "/app";
const visited = new Set();

function include(name, from, optional = false) {
  let directory = from;
  let found;
  while (directory === workspace || directory.startsWith(workspace + "/")) {
    const candidate = path.join(directory, "node_modules", name);
    if (fs.existsSync(path.join(candidate, "package.json"))) {
      found = candidate;
      break;
    }
    directory = path.dirname(directory);
  }
  if (!found) {
    if (optional) return;
    throw new Error(`Dependência Prisma ausente: ${name}`);
  }
  if (visited.has(found)) return;
  visited.add(found);
  const manifest = JSON.parse(fs.readFileSync(path.join(found, "package.json"), "utf8"));
  const destination = path.join("/migration", path.relative(workspace, found));
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(found, destination, {
    recursive: true,
    filter: (entry) => entry !== path.join(found, "node_modules"),
  });
  const extras = manifest.optionalDependencies || {};
  for (const dependency of Object.keys(manifest.dependencies || {})) {
    include(dependency, found, dependency in extras);
  }
  for (const dependency of Object.keys(extras)) include(dependency, found, true);
}

include("prisma", workspace);

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDirectory, "..");
const artifactPath = resolve(
  projectRoot,
  "artifacts/contracts/RastreabilidadeAlimentos.sol/RastreabilidadeAlimentos.json",
);
const outputPath = resolve(
  projectRoot,
  "frontend/src/generated/RastreabilidadeAlimentos.abi.json",
);

const artifact = JSON.parse(await readFile(artifactPath, "utf8"));
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(artifact.abi, null, 2)}\n`);

console.log("ABI atualizada em frontend/src/generated/RastreabilidadeAlimentos.abi.json");

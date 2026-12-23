#!/usr/bin/env node
// Downloads the files behind Pip's natural voices (about 66 MB) into public/voice/, so that our own site serves them.
//
//   npm run voice:fetch
//
// They are too big for git, so CI runs this before it builds the site. Without them the app still builds: it uses the
// device's own voice and offers no choice. Files already here and correct are kept.
//
// The model and voices are Phonon's, from Hugging Face, under Apache 2.0 (public/licenses/phonon-Apache-2.0.txt). Each
// file is checked against its hash. After changing any of them, rename the folder here and in src/ui/voice/voices.ts,
// because browsers keep the old files by address.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const folder = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "public/voice/phonon-31m-v1");
const MODEL = "https://huggingface.co/gradium/phonon-31m-en/resolve/92741c5b07d085ff840e26fea8ce43110b87852f";
const VOICES = "https://huggingface.co/gradium/phonon-voices/resolve/6eb682034a8b7ddf8b0cc14664975b93f1bcb403/voices";

const FILES = [
  ["model.q8.gguf", `${MODEL}/model.q8.gguf`, "a7d9aad2cd6dc66473f24a08bc6d2939030ef4d751ef82349361fbef3272dbae"],
  ["config.json", `${MODEL}/config.json`, "b5d0f88353638370d94035b7d73d7d6577c0554d78f8d7ecfd40490aae39ae85"],
  ["tokenizer.json", `${MODEL}/tokenizer.json`, "691a00068fa7b989f2f3e5ae5daa2d1a5bb319f2d5360deafcfb19a8bb6e7936"],
  ["pippa.safetensors", `${VOICES}/uem82D50GRv2Dwma.safetensors`, "d41a8f01d6e33450f1ce062d332914da10beee99e585dab531750706f187c48a"],
  ["freya.safetensors", `${VOICES}/GgfEkEJtxZR7gnpy.safetensors`, "eb3cd47418349e618408c16bea7153988b3ad04b41a6033039dd474a9a4dcd23"],
  ["imogen.safetensors", `${VOICES}/gDT1nz7Ie36ZhL-C.safetensors`, "1980ab3c35fa98a25b5f3b5e643fd852e14ca8a12a4a26b06aaf1abf2a8c68b1"],
  ["hugh.safetensors", `${VOICES}/YyKcxPG7iIgS3jsK.safetensors`, "3169d74b47a54d1eb15e4c243f56393abe9fe90c7e1c308ecf96ee67618b152a"],
  ["toby.safetensors", `${VOICES}/dME3IWyZBvmh1n1q.safetensors`, "09ab315c7f4b72b4d71e66cb756184cedfb1f14d222d096e115bf95bfe7b29dc"],
  ["alfie.safetensors", `${VOICES}/X6NceqF285Gr04gb.safetensors`, "4de75497fff3030168e8aa6dca23ffeb332b1bc8c25d0bf3507ceadac953ae9c"],
  ["fennick.safetensors", `${VOICES}/cXoIXJ2llS8S0WOW.safetensors`, "a05944e4c69d61d10d66f689175ba0b081930df2d77b22f04d00ac40d3d69ecb"],
  ["fairy-godmother.safetensors", `${VOICES}/QXNr0SvkukLB4wPq.safetensors`, "f390c09f5e279c0f2171995a534b92f5ca5c83443906879da68fc27445f89d89"],
  ["aldric.safetensors", `${VOICES}/gSgG5Tor0GPEnqzC.safetensors`, "a83430cc022b85c83753f859f9e44f406651646dab994fced8ef7a9a88005971"],
  ["bramwell.safetensors", `${VOICES}/y2eiKxtQo2B67deU.safetensors`, "b3cea6789aeb58822af16ba08c4e5105d7febb840dcb67b47f426c19d1a8f209"],
  ["silas.safetensors", `${VOICES}/xPDpsV3F592srkjA.safetensors`, "a09f615b0084980ebc4076d71550bf73ccd8d4df076bbbee4a9beb523a1379d9"],
];

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url).catch((e) => ({ ok: false, status: String(e), headers: new Headers() }));
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (attempt === 5) throw new Error(`${url}: ${r.status}`);
    // Hugging Face limits how much one address may ask for in 5 minutes (429).
    const seconds = Number(r.headers.get("retry-after")) || 2 ** attempt * 5;
    console.log(`${r.status}, trying again in ${seconds} s`);
    await new Promise((done) => setTimeout(done, seconds * 1000));
  }
}

await mkdir(folder, { recursive: true });
for (const [name, url, sha256] of FILES) {
  const path = join(folder, name);
  const have = await readFile(path).catch(() => undefined);
  if (have && hash(have) === sha256) {
    console.log(`kept        ${name}`);
    continue;
  }
  const bytes = await download(url);
  if (hash(bytes) !== sha256) throw new Error(`${name} is not the file we expect. Its hash is ${hash(bytes)}`);
  await writeFile(path, bytes);
  console.log(`downloaded  ${name} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}

import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { LocationModel } from "./engine";
import type { PeersData } from "./discoveries";

export interface LocationIndexEntry {
  id: number;
  name: string;
  iso2: string;
  iso3: string;
  aliases?: string[];
}

export interface ModelIndex {
  version: string;
  builtAt: string;
  worldId: number;
  startYear: number;
  endYear: number;
  locations: LocationIndexEntry[];
}

export interface ModelManifest {
  modelVersion: string;
  builtAt: string;
  source: {
    name: string;
    revision: string;
    publisher: string;
    releaseDate: string;
    nextRevision: string;
    license: string;
    citation: string;
    url: string;
  };
  years: [number, number];
  locations: number;
  validation: Record<string, number>;
}

export const MODEL_VERSION = "v1";
export const MODEL_DIR = path.join(process.cwd(), "public", "model", MODEL_VERSION);

let indexCache: ModelIndex | null = null;
let peersCache: PeersData | null = null;
const locationCache = new Map<number, LocationModel>();

export function getModelIndex(): ModelIndex {
  if (!indexCache) {
    const raw = fs.readFileSync(path.join(MODEL_DIR, "index.json"), "utf-8");
    indexCache = JSON.parse(raw) as ModelIndex;
  }
  return indexCache;
}

export function getManifest(): ModelManifest {
  return JSON.parse(fs.readFileSync(path.join(MODEL_DIR, "manifest.json"), "utf-8")) as ModelManifest;
}

export function getLocation(id: number): LocationModel {
  const cached = locationCache.get(id);
  if (cached) return cached;
  const file = path.join(MODEL_DIR, `loc-${id}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Unknown location: ${id}`);
  }
  const model = JSON.parse(fs.readFileSync(file, "utf-8")) as LocationModel;
  locationCache.set(id, model);
  return model;
}

export function getWorld(): LocationModel {
  return getLocation(getModelIndex().worldId);
}

/** Lightweight annual populations for all countries, used for peer comparisons. */
export function getPeers(): PeersData {
  if (!peersCache) {
    const raw = fs.readFileSync(path.join(MODEL_DIR, "peers.json"), "utf-8");
    peersCache = JSON.parse(raw) as PeersData;
  }
  return peersCache;
}

export function isKnownLocation(id: number): boolean {
  return getModelIndex().locations.some((l) => l.id === id);
}

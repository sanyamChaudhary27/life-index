import "server-only";
import type { Discovery } from "./discovery-types";
import { buildDiscoveries } from "./discoveries";
import { getLocation, getPeers, getWorld } from "./model";
import type { RankSnapshotData } from "./snapshot";

/**
 * Compute the dynamic "whoa" discoveries for a snapshot on the server.
 * Never throws: a discovery-engine hiccup must not take the dashboard down.
 *
 * `when` controls wording: "today" for live snapshots, "then" for saved
 * moments describing a past date.
 */
export function discoveriesForSnapshot(
  snapshot: RankSnapshotData,
  when: "today" | "then" = "today",
): Discovery[] {
  try {
    const world = getWorld();
    const country = snapshot.birth.countryId === world.id ? world : getLocation(snapshot.birth.countryId);
    return buildDiscoveries({ snapshot, world, country, peers: getPeers(), when });
  } catch (error) {
    console.error("discoveries failed", error);
    return [];
  }
}

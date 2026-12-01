import { api } from "./apiClient.js";
import { CATTLE_REFERENCE } from "../constants/references.js";

// "XAJ25415.1_HA|PP755589.1|…" -> { accession: "XAJ25415.1", segment: "HA" }. Splits at the last "_" before the first
// "|", so accessions that contain "_" (e.g. "YP_009724390.1") still parse; segment names (HA, PB2, …) have none.
export function parseGffFeature(gffFeature) {
  const head = gffFeature.split("|")[0];
  const cut = head.lastIndexOf("_");
  return { accession: cut < 0 ? "" : head.slice(0, cut), segment: head.slice(cut + 1) };
}

// Works on a GFF feature name or a region string: both end in "|<reference strain>".
export const isCattleReference = (name) => name.endsWith(`|${CATTLE_REFERENCE}`);

// "HA (XAJ25415.1)"
export function gffFeatureLabel(gffFeature) {
  const { accession, segment } = parseGffFeature(gffFeature);
  return `${segment} (${accession})`;
}

// The cattle-reference GFF feature names, sorted by protein accession.
export async function getCattleGffFeatures() {
  const gffFeatures = await api.discovery.distinctValues({ field: "gff_feature" });
  return gffFeatures.filter(isCattleReference);
}

// [{ field, value }] -> "host=cattle ^ isolation_source=milk", skipping empty values, or undefined when every value is
// empty: Muninn rejects an empty filter, and the client leaves undefined params out. Values go into Muninn's filter
// language as-is, so they must not contain its operators (^ | ! ( )); GFF and region names do, so never pass those.
export function buildFilter(fields, sep = " ^ ") {
  const terms = fields
    .filter(({ value }) => value !== null && value !== undefined && value !== "")
    .map(({ field, value }) => `${field}=${value}`);
  return terms.length > 0 ? terms.join(sep) : undefined;
}

// Sample counts per value of a column (e.g. "host"), largest first, as [{ key, value }] for the bar charts. Logs and
// returns [] on failure, so one failed chart doesn't empty the others.
export async function getSampleCounts(groupBy) {
  try {
    const counts = await api.samples.count({ groupBy });
    return Object.entries(counts)
      .map(([key, value]) => ({ key, value }))
      .sort((a, b) => b.value - a.value);
  } catch (error) {
    console.error(`Error loading ${groupBy} counts`, error);
    return [];
  }
}

// Muninn reports "no change" (ref = alt) and ambiguous "X" calls next to real amino-acid changes. Which of the two an
// endpoint returns varies: variants:freqByCollectionDate drops ref = alt but keeps X, mutations:count keeps both. The
// charts apply this to every response, so they agree with each other and with the live site.
export function isRealChange(ref, alt) {
  return ref !== alt && alt !== "X";
}

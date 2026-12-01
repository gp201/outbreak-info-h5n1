// Muninn names each protein (GFF feature) "<protein accession>_<region>", where the region is
// "<segment>|<reference accession>|<reference strain>", e.g.
//   "XAJ25415.1_HA|PP755589.1|A/cattle/Texas/24-008749-003/2024(H5N1)".
// Some segments have more than one reference, and every mutation is counted against each, so the site shows one
// reference per segment: the cattle one.
export const CATTLE_REFERENCE = "A/cattle/Texas/24-008749-003/2024(H5N1)";

// Deep mutational scanning (phenotype) data exists only on these references: every HA metric, and PB2 "mutdiffsel".
export const DMS_GFF_FEATURE = {
  HA: "XAJ25415.1_HA|2021_HA|A/American_Wigeon/South_Carolina/USDA-000345-001/2021(H5N1)",
  PB2: "XAJ25426.1_PB2|CY018884.1|A/green-winged_teal/Ohio/175/1986(H2N1)",
};

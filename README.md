# Ontario Geology Explorer — Stage 01

An early, static MapLibre GL JS portfolio map focused on the Sudbury region. The repository intentionally contains **no invented geometry** and no OGS data file yet. Add the official MRD126-REV1 polygon data locally after checking the publication's terms for the public portfolio use you intend.

## Plan review: what to adjust

1. **Use MRD126-REV1, not “MRD126 latest revision.”** OGS identifies Revision 1, issued 2011, as the updated release. I found no later MRD126 revision in the current official catalogue.
2. **Do not use MRD126-REV1 as a complete Ontario bedrock map.** OGS says southern Ontario bedrock was not compiled for this project. Its intended display scale is 1:250,000 and smaller; the readme reports historical feature positional accuracy within about 5 km. Sudbury is a sensible first region in the Precambrian compilation. This layer should not be presented as site-specific geology.
3. **Confirm reproduction terms before publishing the data.** The MRD126-REV1 publication PDF says non-commercial use is permitted for unsubstantial excerpts with attribution, while substantial reproduction or value-added products require prior written permission. A public map displaying a regional data subset may count as substantial or value-added. Ask OGS/Publication Services before committing the dataset to a public GitHub Pages repository. The app source can be public without the data; for a public map, get written guidance or permission.
4. **Keep the first stage small.** This version only supports a single polygon layer and its source attributes. Surficial geology, elevation/hillshade, hydrography, and line features can be added after the bedrock data preparation and licensing are settled.
5. **Treat rock-type buckets carefully.** The source has a primary-rock field, but its value categories may not map cleanly to just “igneous / sedimentary / metamorphic.” First inspect its distinct values and preserve the original classification. We should only add those three broad filters after writing and documenting an explicit mapping table.


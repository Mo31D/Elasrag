# Production correction
The user's iPhone screenshot showed severe scan texture distortion. The scan is disabled and the original mapped Bridge House is restored; Stock Ghyll stays enabled. Do not activate the decimated scan again until UV integrity is verified and a replacement asset is available.

# Real-world scan integration — direct game release

The owner requested normal production gameplay rather than a separate preview. The registered photogrammetry model for Bridge House (OSM 389884072) is now loaded by default, without a query parameter. If loading fails, the previous authored model is retained as fallback. Stock Ghyll terrain integration is unchanged. The registration is still provisional: yaw has a possible 180-degree ambiguity, the scanned surroundings may overlap terrain, and arch clearance and under-arch player collision have not been field-tested. No final geographic certification is claimed.

The source scan is CC BY 4.0, CT Aerial Surveys, https://sketchfab.com/3d-models/bridge-house-312cdbb9d9194c1fbf98bf9db0cbb3bc . Geometry simplified, texture resized and coordinate transform applied. Full third-party credits are available in the game's public scan folder and linked from the title screen.

The other five uploaded models remain stored in the repository: Roman Fort and Strong Room require site-plan registration; High Sweden Bridge needs GIS coverage and a deck collision; falcon needs an animated rig; coffee maker needs a selected venue and scale. No false placements are introduced. Area 3 is incomplete; noncommercial scans are excluded.

The Pages workflow checks and installs the uploaded ZIP; no script from the archive is executed. Standard lint, unit tests and Vite build run before publishing.

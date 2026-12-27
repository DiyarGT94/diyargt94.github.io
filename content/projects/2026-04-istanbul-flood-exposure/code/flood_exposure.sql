-- Flood exposure on Istanbul's European side
-- PostgreSQL + PostGIS, all layers in TUREF / TM30 (EPSG:5254)
-- Queries from GEO 312E labs 4 and 5, spring 2026; comments translated, layer names shortened.
--
-- poi, roads, buildings, settlement, districts : course layers, from OpenStreetMap
-- flooding_areas : 250 m buffer around water bodies, intersected with ground below 25 m

-- 1. Schools inside the flood-prone zone, with their district.
--    The flood polygons overlap. Joined one by one, a school that stands in two of them comes back twice:
--    without DISTINCT the query returned six rows for four schools.
SELECT DISTINCT p.name AS school_name, m.ilce_adi AS district_name
FROM   municipalities.poi AS p,
       municipalities.districts AS m,
       municipalities.flooding_areas AS f
WHERE  p.fclass = 'school'
  AND  ST_Intersects(p.geom, f.geom)
  AND  ST_Intersects(p.geom, m.geom)
ORDER  BY school_name;

-- For the other questions the polygons are dissolved into one zone first. It keeps every row single, and a building
-- that one polygon covers partly and its neighbour completely is no longer reported as partly covered.
CREATE TEMP TABLE zone AS
SELECT ST_Union(geom) AS geom FROM municipalities.flooding_areas;

-- 2. Settlements touched by the zone, once for every district they lie in.
SELECT DISTINCT s.name AS settlement_name, m.ilce_adi AS district_name
FROM   municipalities.settlement AS s
JOIN   zone AS z ON ST_Intersects(s.geom, z.geom)
JOIN   municipalities.districts AS m ON ST_Intersects(s.geom, m.geom)
ORDER  BY settlement_name, district_name;

-- 3. Cost estimate for the buildings reached by the zone.
SELECT SUM(b.area * b.unit_price) AS total_damage_cost
FROM   municipalities.buildings AS b
JOIN   zone AS z ON ST_Intersects(b.geom, z.geom);

-- 4. Points of interest completely inside the zone.
SELECT p.*
FROM   municipalities.poi AS p
JOIN   zone AS z ON ST_Within(p.geom, z.geom)
ORDER  BY p.fid;

-- 5. Roads that run through the zone and out again.
SELECT r.*
FROM   municipalities.roads AS r
JOIN   zone AS z ON ST_Crosses(r.geom, z.geom)
ORDER  BY r.fid;

-- 6. Settlements that only share a boundary with it.
SELECT s.*
FROM   municipalities.settlement AS s
JOIN   zone AS z ON ST_Touches(s.geom, z.geom)
ORDER  BY s.fid;

-- 7. Buildings only partly covered.
SELECT b.*
FROM   municipalities.buildings AS b
JOIN   zone AS z ON ST_Overlaps(b.geom, z.geom)
ORDER  BY b.fid;

-- 8. The smallest convex outline around the exposed points.
SELECT ST_ConvexHull(ST_Collect(p.geom)) AS geom
FROM   municipalities.poi AS p
JOIN   zone AS z ON ST_Within(p.geom, z.geom);

-- 9. Exposed points counted by district.
SELECT m.ilce_adi, COUNT(*) AS points, m.geom
FROM   municipalities.districts AS m
JOIN   municipalities.poi AS p ON ST_Within(p.geom, m.geom)
JOIN   zone AS z ON ST_Within(p.geom, z.geom)
GROUP  BY m.ilce_adi, m.geom
ORDER  BY points DESC, m.ilce_adi;

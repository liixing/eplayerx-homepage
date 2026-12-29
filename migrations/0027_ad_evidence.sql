-- Existing reviewed intervals stay readable. Only new detector reports carry evidence.
ALTER TABLE screen_ad_segments ADD COLUMN algorithm_version INTEGER;
ALTER TABLE screen_ad_segments ADD COLUMN evidence TEXT CHECK (evidence IN ('label','promotion'));
ALTER TABLE screen_ad_segments ADD COLUMN hit_count INTEGER CHECK (hit_count BETWEEN 2 AND 1024);

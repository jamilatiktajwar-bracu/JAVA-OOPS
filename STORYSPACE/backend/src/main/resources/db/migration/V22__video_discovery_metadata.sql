-- Catalog/search v2: creator video category + tags for public discovery.
-- Compatible with PostgreSQL and H2. Existing videos default to GENERAL
-- with no tags; visibility stays PRIVATE until explicitly published.
ALTER TABLE video_assets ADD COLUMN category VARCHAR(40) NOT NULL DEFAULT 'GENERAL';
ALTER TABLE video_assets ADD COLUMN tags VARCHAR(500) NOT NULL DEFAULT '';
ALTER TABLE video_assets ADD CONSTRAINT ck_video_category
    CHECK (category IN ('GENERAL','MUSIC','GAMING','EDUCATION','NEWS','SPORTS',
                        'FILM','TECH','COMEDY','KIDS','TRAVEL','FOOD'));
CREATE INDEX idx_video_assets_public_discovery
    ON video_assets(visibility, status, category, created_at DESC);

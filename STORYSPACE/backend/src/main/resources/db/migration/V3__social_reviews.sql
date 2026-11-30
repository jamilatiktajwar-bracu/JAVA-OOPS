-- Public-profile visibility, per-title sharing, follows, and moderated community reviews.
ALTER TABLE accounts ADD COLUMN public_profile BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE accounts ADD COLUMN public_bio VARCHAR(240) NOT NULL DEFAULT '';
ALTER TABLE user_library ADD COLUMN public_visible BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE social_follows (
 id UUID PRIMARY KEY,
 follower_id UUID NOT NULL,
 following_id UUID NOT NULL,
 created_at TIMESTAMP WITH TIME ZONE NOT NULL,
 CONSTRAINT fk_social_follower FOREIGN KEY (follower_id) REFERENCES accounts(id),
 CONSTRAINT fk_social_following FOREIGN KEY (following_id) REFERENCES accounts(id),
 CONSTRAINT uq_social_follow UNIQUE (follower_id, following_id),
 CONSTRAINT ck_social_no_self_follow CHECK (follower_id <> following_id)
);
CREATE INDEX idx_social_follower ON social_follows(follower_id);
CREATE INDEX idx_social_following ON social_follows(following_id);

CREATE TABLE community_reviews (
 id UUID PRIMARY KEY,
 account_id UUID NOT NULL,
 title_id UUID NOT NULL,
 rating INTEGER NOT NULL,
 body VARCHAR(1200) NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
 created_at TIMESTAMP WITH TIME ZONE NOT NULL,
 updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
 CONSTRAINT fk_review_account FOREIGN KEY (account_id) REFERENCES accounts(id),
 CONSTRAINT fk_review_title FOREIGN KEY (title_id) REFERENCES catalog_titles(id),
 CONSTRAINT uq_review_author_title UNIQUE (account_id, title_id),
 CONSTRAINT ck_review_rating CHECK (rating BETWEEN 1 AND 5),
 CONSTRAINT ck_review_status CHECK (status IN ('PENDING','APPROVED','REJECTED'))
);
CREATE INDEX idx_reviews_title_status ON community_reviews(title_id, status, created_at);
CREATE INDEX idx_reviews_status_created ON community_reviews(status, created_at);

CREATE TABLE review_helpful_votes (
 id UUID PRIMARY KEY,
 review_id UUID NOT NULL,
 account_id UUID NOT NULL,
 created_at TIMESTAMP WITH TIME ZONE NOT NULL,
 CONSTRAINT fk_helpful_review FOREIGN KEY (review_id) REFERENCES community_reviews(id) ON DELETE CASCADE,
 CONSTRAINT fk_helpful_account FOREIGN KEY (account_id) REFERENCES accounts(id),
 CONSTRAINT uq_helpful_review_account UNIQUE (review_id, account_id)
);
CREATE INDEX idx_helpful_review ON review_helpful_votes(review_id);

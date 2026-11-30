-- Member-submitted review reports with one report per member/review pair.
CREATE TABLE community_review_reports (
    id UUID PRIMARY KEY,
    review_id UUID NOT NULL,
    reporter_id UUID NOT NULL,
    reason VARCHAR(400) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_review_report_review FOREIGN KEY (review_id) REFERENCES community_reviews(id) ON DELETE CASCADE,
    CONSTRAINT fk_review_reporter FOREIGN KEY (reporter_id) REFERENCES accounts(id),
    CONSTRAINT uq_review_report_once UNIQUE (review_id, reporter_id),
    CONSTRAINT ck_review_report_status CHECK (status IN ('OPEN', 'DISMISSED', 'ACTIONED'))
);
CREATE INDEX idx_review_reports_status_created ON community_review_reports(status, created_at);

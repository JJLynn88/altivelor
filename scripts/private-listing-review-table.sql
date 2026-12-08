CREATE TABLE IF NOT EXISTS review_listing_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  listing_id INT NOT NULL,
  reviewer VARCHAR(128) NOT NULL,
  action ENUM('evidence_requested', 'scope_reviewed') NOT NULL,
  note VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX (listing_id, id),
  FOREIGN KEY (listing_id) REFERENCES exchange_listings(id)
);

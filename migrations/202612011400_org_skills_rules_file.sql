ALTER TABLE settings ADD COLUMN skills_rules_file TEXT NOT NULL DEFAULT '';

CREATE TRIGGER settings_clear_replaced_skills_rules_file
AFTER UPDATE OF skills_repository ON settings
WHEN NEW.skills_repository COLLATE NOCASE != OLD.skills_repository
 AND NEW.skills_rules_file != ''
BEGIN
  UPDATE settings SET skills_rules_file = '' WHERE org_id = NEW.org_id;
END;

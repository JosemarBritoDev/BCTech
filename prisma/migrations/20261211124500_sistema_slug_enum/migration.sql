CREATE TYPE "OfficeSystemSlug" AS ENUM ('bctech', 'atosoffice', 'bchealth', 'bcmodas', 'matcom');

ALTER TABLE "office_tasks"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

ALTER TABLE "office_notes"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

ALTER TABLE "demo_credentials"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

ALTER TABLE "message_templates"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

ALTER TABLE "roadmap_items"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

ALTER TABLE "monitored_services"
  ALTER COLUMN "systemSlug" TYPE "OfficeSystemSlug"
  USING (
    CASE LOWER("systemSlug")
      WHEN 'atos-office' THEN 'atosoffice'
      WHEN 'britoscode-health' THEN 'bchealth'
      ELSE LOWER("systemSlug")
    END
  )::"OfficeSystemSlug";

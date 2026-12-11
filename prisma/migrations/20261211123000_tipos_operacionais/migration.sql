CREATE TYPE "TicketCategory" AS ENUM ('BUG', 'IMPROVEMENT', 'FEATURE', 'SUPPORT');
CREATE TYPE "OfficeTaskPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');
CREATE TYPE "MessageChannel" AS ENUM ('WHATSAPP', 'EMAIL', 'COMMERCIAL', 'SUPPORT');
CREATE TYPE "ShortcutGroup" AS ENUM ('INFRASTRUCTURE', 'FINANCIAL', 'MARKETING', 'DEVELOPMENT');
CREATE TYPE "RoadmapPriority" AS ENUM ('NORMAL', 'HIGH', 'URGENT');
CREATE TYPE "RoadmapStatus" AS ENUM ('IDEA', 'PLANNING', 'IN_DEV', 'DEPLOYED');
CREATE TYPE "HostingProvider" AS ENUM ('VERCEL', 'ORACLE_CLOUD_VPS', 'RENDER', 'SUPABASE');
CREATE TYPE "MonitoredServiceStatus" AS ENUM ('ONLINE', 'DEGRADED', 'OFFLINE', 'UNKNOWN');

ALTER TABLE "tickets" ALTER COLUMN "category" DROP DEFAULT;
ALTER TABLE "tickets"
  ALTER COLUMN "category" TYPE "TicketCategory"
  USING (
    CASE UPPER("category")
      WHEN 'BUG' THEN 'BUG'
      WHEN 'IMPROVEMENT' THEN 'IMPROVEMENT'
      WHEN 'FEATURE' THEN 'FEATURE'
      ELSE 'SUPPORT'
    END
  )::"TicketCategory";
ALTER TABLE "tickets" ALTER COLUMN "category" SET DEFAULT 'SUPPORT';

ALTER TABLE "office_tasks" ALTER COLUMN "priority" DROP DEFAULT;
ALTER TABLE "office_tasks"
  ALTER COLUMN "priority" TYPE "OfficeTaskPriority"
  USING (
    CASE UPPER("priority")
      WHEN 'LOW' THEN 'LOW'
      WHEN 'HIGH' THEN 'HIGH'
      WHEN 'URGENT' THEN 'URGENT'
      ELSE 'NORMAL'
    END
  )::"OfficeTaskPriority";
ALTER TABLE "office_tasks" ALTER COLUMN "priority" SET DEFAULT 'NORMAL';

ALTER TABLE "message_templates"
  ALTER COLUMN "channel" TYPE "MessageChannel"
  USING UPPER("channel")::"MessageChannel";

ALTER TABLE "quick_shortcuts"
  ALTER COLUMN "group" TYPE "ShortcutGroup"
  USING UPPER("group")::"ShortcutGroup";

ALTER TABLE "roadmap_items" ALTER COLUMN "priority" DROP DEFAULT;
ALTER TABLE "roadmap_items"
  ALTER COLUMN "priority" TYPE "RoadmapPriority"
  USING (
    CASE UPPER("priority")
      WHEN 'HIGH' THEN 'HIGH'
      WHEN 'URGENT' THEN 'URGENT'
      ELSE 'NORMAL'
    END
  )::"RoadmapPriority";
ALTER TABLE "roadmap_items" ALTER COLUMN "priority" SET DEFAULT 'NORMAL';

ALTER TABLE "roadmap_items" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "roadmap_items"
  ALTER COLUMN "status" TYPE "RoadmapStatus"
  USING UPPER("status")::"RoadmapStatus";
ALTER TABLE "roadmap_items" ALTER COLUMN "status" SET DEFAULT 'IDEA';

ALTER TABLE "monitored_services"
  ALTER COLUMN "hostingProvider" TYPE "HostingProvider"
  USING UPPER(REPLACE("hostingProvider", ' ', '_'))::"HostingProvider";

ALTER TABLE "monitored_services" ALTER COLUMN "lastStatus" DROP DEFAULT;
ALTER TABLE "monitored_services"
  ALTER COLUMN "lastStatus" TYPE "MonitoredServiceStatus"
  USING UPPER("lastStatus")::"MonitoredServiceStatus";
ALTER TABLE "monitored_services" ALTER COLUMN "lastStatus" SET DEFAULT 'UNKNOWN';

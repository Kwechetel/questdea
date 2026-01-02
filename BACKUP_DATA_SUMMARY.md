# Backup Data Summary

## What Data is Being Backed Up

The `/admin/backups` system creates JSON backups of the following database tables:

### ✅ Currently Backed Up

1. **Users** (`users`)
   - All user accounts and authentication data
   - Note: Users are preserved during restore to maintain admin access

2. **Leads** (`leads`)
   - All lead submissions from contact forms
   - Includes: name, email, phone, business, budget, message, status

3. **Clients** (`clients`)
   - Client information linked to users
   - Includes: company name, phone, user association

4. **Projects** (`projects`)
   - All project records
   - Includes: title, status, description, client association

5. **Case Studies** (`caseStudies`)
   - All case study content
   - Includes: title, slug, summary, stack, cover image, body, published status

6. **Insights** (`insights`)
   - All insight/blog posts
   - Includes: title, slug, summary, cover image, body, published status

7. **Team Members** (`teamMembers`)
   - All team member profiles
   - Includes: name, role, bio, image, social links

8. **WhatsApp Messages** (`whatsAppMessages`)
   - **Limited to 10,000 most recent messages** (to prevent huge backups)
   - Ordered by creation date (newest first)
   - Includes: message content, sender, recipient, timestamps, status

9. **WhatsApp Contacts** (`whatsAppContacts`)
   - All WhatsApp contact records
   - Includes: phone numbers, names, last message timestamps, source

10. **Pricing Tiers** (`pricingTier`) ✅ **NEW**
    - All pricing tier configurations
    - Includes: tier number, title, price, description, features, colors, deliverables, bestFor, outcome, isActive, order

11. **Additional Services** (`additionalService`) ✅ **NEW**
    - All additional service offerings
    - Includes: title, price, description, features, deliverables, bestFor, outcome, icon, colors, isActive, order

12. **Settings** (`setting`) ✅
    - Application settings and configuration
    - Includes: key, value, description, updatedBy

13. **Activity Logs** (`activityLog`) ✅ **NEW**
    - System activity and audit logs
    - **Limited to 10,000 most recent** (to prevent huge backups)
    - Includes: userId, userName, userEmail, activityType, description, metadata, ipAddress, userAgent, timestamps

14. **Page Views** (`pageView`) ✅ **NEW**
    - Analytics and page view tracking
    - **Limited to 10,000 most recent** (to prevent huge backups)
    - Includes: path, referrer, userAgent, ipAddress, country, isNewVisitor, sessionId, timestamps

### ✅ All Data Types Now Backed Up!

All important database tables are now included in backups.

## Backup Format

- **Format**: JSON files
- **Version**: 1.2 (includes all 14 data types: core data, pricing, services, settings, logs, and analytics)
- **Naming**: `backup_YYYY-MM-DD_HH-MM-SS.json`
- **Location**: 
  - Local: `backups/` directory
  - Vercel: Vercel Blob Storage (`backups/` path)

## Backup Size Considerations

- WhatsApp messages are limited to **10,000 most recent** to prevent backups from becoming too large
- If you have more than 10,000 messages, older messages won't be included in backups
- Consider using Neon's built-in point-in-time recovery for complete message history

## Restore Behavior

When restoring a backup:
- **Users are preserved** (not deleted) to maintain admin access
- Other data can be cleared before restore if `clearExisting` is enabled
- Data is restored using `upsert` operations (updates existing, creates new)

## Recommendations

1. **Regular Backups**: Create backups regularly, especially before major changes
2. **Download Backups**: Download backups to your local machine for extra safety
3. **Test Restores**: Periodically test restore procedures to ensure backups work
4. **Neon Backups**: Use Neon's built-in point-in-time recovery for complete database backups
5. **Version Compatibility**: Backups version 1.0 are still supported, but new backups use version 1.1

## Update History

- **Version 1.2** (Latest): Added Activity Logs and Page Views to backups (with 10,000 record limits)
- **Version 1.1**: Added Pricing Tiers, Additional Services, and Settings to backups
- **Version 1.0**: Original backup format with core tables


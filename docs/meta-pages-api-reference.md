# Meta Pages API - Reference Documentation

> **Purpose**: This document contains important information about Meta Pages API for integration into the Social Media Analytics Platform. This will be used as a reference when implementing Facebook/Meta posting functionality.

## Overview

The Pages API is a set of Facebook Graph API endpoints that apps can use to create and manage a Page's settings and content.

---

## Key Components

### 1. Access Tokens

**Important Points:**
- **Page Access Tokens** are required for most endpoints
- Tokens are unique to each: Page + App User + App combination
- Tokens have expiration times
- To get a token, the app User must:
  - Own the Page, OR
  - Be able to perform a Task on the Page

**Token Types:**
- User Access Token (initial token from login)
- Page Access Token (for Page operations)

**Token Flow:**
```
User Login → User Access Token → Exchange for Page Access Token → Use for Page API calls
```

---

### 2. Authentication Methods

#### Facebook Login for Business
- **Preferred method** for Tech Providers and business app developers
- Allows app users to log into your app
- Enables requesting permissions to access business clients' assets
- Use this for Business Manager integration

#### Facebook Login (Standard)
- Standard OAuth flow for regular users
- Can also be used but Login for Business is preferred for business apps

---

### 3. Permissions

**Critical Information:**
- Most endpoints require **one or more permissions**
- Permissions must be **granted by app users**
- All permissions require **App Review** before going live
- For Business apps: Permissions must be approved for **Advanced access**

**Common Permissions Needed:**

**For Basic Posting (Get Started):**
- `pages_show_list` - List user's pages (REQUIRED)
- `pages_manage_metadata` - Manage Page metadata (REQUIRED)
- `pages_manage_posts` - Create and manage posts on Page (REQUIRED)
- `pages_manage_read_engagement` - Read and manage engagement data (REQUIRED)

**For Advanced Page Management:**
- `pages_manage_engagement` - Manage engagement on Page (REQUIRED for comments)
- `pages_read_engagement` - Read page engagement data (REQUIRED for comments)
- `pages_read_user_engagement` - Read user engagement data (REQUIRED for comments)
- `pages_read_user_content` - Read user content
- `publish_video` - Required if publishing videos to Page
- `business_management` - Manage business assets (if using Business Manager or business system user)

**For Comments and @Mentions:**
- `pages_manage_engagement` - Manage engagement (REQUIRED)
- `pages_read_engagement` - Read engagement (REQUIRED)
- `pages_read_user_engagement` - Read user engagement (REQUIRED)
- **Page Mentioning** feature - Required for @mentions

**For Page Insights:**
- `pages_read_engagement` - Read engagement data (REQUIRED)
- `read_insights` - Read insights data (REQUIRED)
- **ANALYZE** task - Required to access insights

**For Page Search:**
- **User Access Token** - If app user is logged into Facebook (with app secret)
- **App Access Token** - If app user is NOT logged into Facebook:
  - **Page Public Metadata Access** feature - For searching public Page information
  - **Page Public Content Access** feature - For competitive analysis

**Permission Granting:**
- Through Facebook Login (standard flow)
- Through Business Manager (if app is claimed by a Business)

---

### 4. Tasks System

**What are Tasks?**
- Tasks allow Users to perform specific actions on a Page
- When a User uses an app to interact with a Page, Meta checks if the User has been approved for a task that permits that action

**Available Tasks:**

| Task | Permitted Actions |
|------|------------------|
| **ADVERTISE** | Create ads, Create unpublished Page Posts, Create ads for connected Instagram account |
| **ANALYZE** | View Insights of the Page, View which Page admin published a post or comment |
| **CREATE_CONTENT** | Publish content as the Page on the Page |
| **MANAGE** | Assign and manage Page tasks |
| **MANAGE_LEADS** | View and manage leads |
| **MESSAGING** | Send messages as the Page |
| **MODERATE** | Respond to comments, Delete comments, Instagram operations (if connected) |
| **VIEW_MONETIZATION_INSIGHTS** | View monetization insights |

**Important Note:**
- If a person is given **Admin access** to a Page in the UI, that person can perform **all tasks** on that Page

---

### 5. Features

**What are Features?**
- Some endpoints require a **Feature** which must be approved through App Review
- Features allow access to public Page data without a permission
- Features enable the ability to perform tasks on the Page
- Refer to each endpoint's reference to determine which Feature it requires

---

### 6. Page-Scoped User IDs (PSID)

**Definition:**
- Users who interact with Pages are identified by **Page-Scoped User IDs (PSID)**
- PSIDs are unique to each User-Page pair
- Pages API and Messenger Platform endpoints rely on PSIDs
- Use PSID to identify:
  - User's interactions with a Page
  - User's public Messenger conversations with that Page

---

### 7. Mentions

**Capability:**
- @mentions allows your Page to publicly reply to a specific person
- Can mention users who have:
  - Posted on your Page
  - Commented on your Page post
- Can be used in comments or replies

---

### 8. Rate Limits

**Important:**
- All Pages endpoint requests are subject to **Rate Limiting**
- Monitor your app's current call count consumption in the App Dashboard
- Implement rate limit handling in the application

---

### 9. Meta Webhooks for Pages

**Real-time Notifications:**
- Get real-time notifications when:
  - A user comments on a Page post
  - A user reacts to your Page post
- Useful for engagement tracking and real-time updates

---

## How It Works - Typical Flow

### Step-by-Step Process:

1. **Get User Access Token**
   - Implement Facebook Login for Business
   - User logs in and grants required permissions:
     - `pages_manage_metadata`
     - `pages_manage_posts`
     - `pages_manage_read_engagement`
     - `pages_show_list`
   - Receive User Access Token

2. **Query User's Pages**
   - Use User Access Token to query: `GET /me/accounts` or `GET /user_id/accounts`
   - This returns all Pages the user has access to
   - Response includes: Page ID, Page Access Token, Page name, available tasks

3. **Capture Page Information**
   - For each Page in the response, capture:
     - **Page ID** (`id` field)
     - **Page Access Token** (`access_token` field) - Note: This is short-lived
     - **Page Name** (`name` field) - For UI display
     - **Available Tasks** (`tasks` array) - Verify CREATE_CONTENT is included

4. **Exchange for Long-Lived Token (Important)**
   - The Page Access Token from step 3 is short-lived
   - Exchange it for a long-lived Page Access Token
   - Store the long-lived token securely in database

5. **Publish Post**
   - Use Page ID and Page Access Token to POST to `/{page-id}/feed`
   - Include message content and access_token
   - Store returned post ID for tracking

6. **Verify Post**
   - Use GET `/{page-id}/feed` to verify post was published
   - Match post ID to confirm success

7. **Handle Multiple Pages**
   - User may grant access to multiple Pages
   - Capture each Page ID and its respective token
   - Provide UI for user to select which Page to target
   - Store all Page associations in database

---

## App Review Requirements

**Critical for Production:**
- All Page-related **Permissions** require App Review
- All **Features** require App Review
- Apps in **Development Mode** can request any Permission from:
  - Any app User who has a Role on the app
- For Business apps (no app modes):
  - Permissions must be approved for **Advanced access**
  - Before they can be granted by app users without a role on the app

---

## Integration Points for Our Application

### What We Need to Implement:

1. **Authentication Flow**
   - Facebook Login for Business integration
   - Request required permissions:
     - `pages_manage_metadata`
     - `pages_manage_posts`
     - `pages_manage_read_engagement`
     - `pages_show_list`
   - Token exchange (User Token → Page Token)
   - Exchange short-lived Page tokens for long-lived tokens
   - Token storage (encrypted in database)

2. **Page Management**
   - Call `GET /me/accounts` to get user's Pages
   - Store for each Page:
     - Page ID
     - Page Access Token (long-lived)
     - Page Name (for UI)
     - Available Tasks (verify CREATE_CONTENT)
     
Changelog
Facebook Pages and related endpoints and fields will be made available for the new Pages experience in the future.

November, 15 2025
Page Insights API Updates

Applies to all versions.

On November 15, 2025, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. Learn more.

page_fans (Alternative: page_follows)
Page_fans_locale
Page_fans_city (Alternative: page_follows_city)
Page_fans_country (Alternative: page_follows_country)
Page_fan_adds
Page_fan_adds_unique
Page_fan_removes
page_fan_removes_unique*
page_impressions* (Alternative: page_media_view)
page_impressions_paid* (Alternative: page_media_view with is_from_ads breakdown)
page_impressions_viral*
page_impressions_nonviral*
post_impressions* (Alternative: post_media_view)
post_impressions_paid* (Alternative: post_media_view with is_from_ads breakdown)
post_impressions_fan* (Alternative: post_media_view with is_from_followers breakdown)
post_impressions_organic* (Alternative: post_media_view with is_from_ads breakdown)
post_impressions_viral*
post_impressions_nonviral*
September, 16 2024
Page Insights API Updates

Applies to all versions.

The following Page Insights metrics have been deprecated for all API versions. The API returns an invalid metric error when calling any of these metrics.

page_call_phone_clicks_logged_in_by_locale_unique
page_call_phone_clicks_logged_in_count
page_call_phone_clicks_logged_in_unique
page_consumptions_by_consumption_type
page_consumptions_by_consumption_type_unique
page_consumptions_unique
page_cta_clicks_logged_in_total
page_cta_clicks_logged_in_unique
page_daily_follows_by_paid_non_paid_unique
page_daily_follows_by_source
page_daily_follows_by_source_unique
page_daily_unfollows_by_source
page_daily_unfollows_by_source_unique
page_fans_by_like_source
page_fans_by_like_source_unique
page_fans_by_unlike_source
page_fans_by_unlike_source_unique
page_fans_online
page_fans_online_per_day
page_get_directions_clicks_logged_in_count
page_get_directions_clicks_logged_in_unique
page_impressions_by_age_gender_unique
page_impressions_by_city_unique
page_impressions_by_country_id_unique
page_impressions_by_country_unique
page_impressions_by_locale_unique
page_impressions_by_paid_non_paid
page_impressions_by_paid_non_paid_unique
page_impressions_by_story_type
page_impressions_by_story_type_unique
page_impressions_organic_unique_v2
page_impressions_organic_v2
page_impressions_frequency_distribution
page_impressions_viral_frequency_distribution
page_negative_feedback
page_negative_feedback_by_type
page_negative_feedback_by_type_unique
page_negative_feedback_unique
page_places_checkin_total
page_places_checkin_total_unique
page_palces_checkins_by_age_gender
page_places_checkins_by_city
page_places_checkins_by_country
page_places_checkins_by_locale
page_posts_impressions_by_paid_non_paid
page_posts_impressions_by_paid_non_paid_unique
page_posts_impressions_frequency_distribution
page_posts_impressions_organic
page_posts_impressions_organic_unique
page_posts_impressions_organic_v2 (on hold)
page_story_adds_by_country_unique
page_tab_views_login_top
page_tab_views_login_top_unique
page_tab_views_logout_top
page_views
page_views_external_referrals
page_views_login_unique
page_views_login
page_views_logout
page_views_unique
page_website_clicks_logged_in_by_city_unique
page_website_clicks_logged_in_by_country_unique
page_website_clicks_logged_in_by_locale_unique
page_website_clicks_logged_in_count
page_website_clicks_logged_in_unique
post_clicks_unique*
post_clicks_by_type_unique
post_cta_clicks_by_type
post_cta_clicks_total
post_engaged_fan
post_engaged_users*
post_impressions_by_paid_non_paid
post_impressions_by_story_type*
post_impressions_by_story_type_unique*
post_negative_feedback*
post_negative_feedback_by_type*
post_negative_feedback_by_type_unique*
post_negative_feedback_unique*
June 17, 2024
Page Insights API Updates

Applies to all versions.

On September 16, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. Learn more.

page_call_phone_clicks_logged_in_by_locale_unique
page_call_phone_clicks_logged_in_count
page_call_phone_clicks_logged_in_unique
page_consumptions_by_consumption_type
page_consumptions_by_consumption_type_unique
page_consumptions_unique
page_cta_clicks_logged_in_total
page_cta_clicks_logged_in_unique
page_daily_follows_by_paid_non_paid_unique
page_daily_follows_by_source
page_daily_follows_by_source_unique
page_daily_unfollows_by_source
page_daily_unfollows_by_source_unique
page_fans_by_like_source
page_fans_by_like_source_unique
page_fans_by_unlike_source
page_fans_by_unlike_source_unique
page_fans_online
page_fans_online_per_day
page_get_directions_clicks_logged_in_count
page_get_directions_clicks_logged_in_unique
page_impressions_by_age_gender_unique
page_impressions_by_city_unique
page_impressions_by_country_id_unique
page_impressions_by_country_unique
page_impressions_by_locale_unique
page_impressions_by_paid_non_paid
page_impressions_by_paid_non_paid_unique
page_impressions_by_story_type
page_impressions_by_story_type_unique
page_impressions_organic_unique_v2
page_impressions_organic_v2
page_impressions_frequency_distribution
page_impressions_viral_frequency_distribution
page_negative_feedback
page_negative_feedback_by_type
page_negative_feedback_by_type_unique
page_negative_feedback_unique
page_places_checkin_total
page_places_checkin_total_unique
page_palces_checkins_by_age_gender
page_places_checkins_by_city
page_places_checkins_by_country
page_places_checkins_by_locale
page_posts_impressions_by_paid_non_paid
page_posts_impressions_by_paid_non_paid_unique
page_posts_impressions_frequency_distribution
page_posts_impressions_organic
page_posts_impressions_organic_unique
page_posts_impressions_organic_v2 (on hold)
page_story_adds_by_country_unique
page_tab_views_login_top
page_tab_views_login_top_unique
page_tab_views_logout_top
page_views
page_views_external_referrals
page_views_login_unique
page_views_login
page_views_logout
page_views_unique
page_website_clicks_logged_in_by_city_unique
page_website_clicks_logged_in_by_country_unique
page_website_clicks_logged_in_by_locale_unique
page_website_clicks_logged_in_count
page_website_clicks_logged_in_unique
post_clicks_unique*
post_clicks_by_type_unique
post_cta_clicks_by_type
post_cta_clicks_total
post_engaged_fan
post_engaged_users*
post_impressions_by_paid_non_paid
post_impressions_by_story_type*
post_impressions_by_story_type_unique*
post_negative_feedback*
post_negative_feedback_by_type*
post_negative_feedback_by_type_unique*
post_negative_feedback_unique*
March 14, 2024
Page Insights Metrics Deprecation

Applies to all versions.

On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. Learn more.

December 14, 2023
Page Insights Metrics Deprecation

Applies to all versions on March 14, 2024.

On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. Learn more.

page_actions_post_reactions_anger_total
page_actions_post_reactions_haha_total
page_actions_post_reactions_like_total
page_actions_post_reactions_love_total
page_actions_post_reactions_sorry_total
page_actions_post_reactions_total
page_actions_post_reactions_wow_total
page_call_phone_clicks_by_age_gender_logged_in_unique
page_call_phone_clicks_by_site_logged_in_unique
page_call_phone_clicks_logged_in_by_city_unique
page_call_phone_clicks_logged_in_by_country_unique
page_call_phone_clicks_logged_in_by_locale_unique
page_consumptions
page_content_activity
page_content_activity_by_action_type
page_content_activity_by_action_type_unique
page_content_activity_by_age_gender_unique
page_content_activity_by_city_unique
page_content_activity_by_country_unique
page_content_activity_by_locale_unique
page_content_activity_unique
page_cta_clicks_by_age_gender_logged_in_unique
page_cta_clicks_by_site_logged_in_unique
page_cta_clicks_logged_in_by_city_unique
page_cta_clicks_logged_in_by_country_unique
page_cta_clicks_logged_in_by_locale_unique
page_daily_follows_by_source_unique
page_daily_unfollows_by_source_unique
page_engaged_users
page_fans_by_like_source_unique
page_fans_by_like_source
page_fans_by_unlike_source_unique
page_fans_by_unlike_source
page_fans_gender_age
page_follows_city
page_follows_country
page_follows_gender_age
page_follows_locale
page_get_directions_clicks_by_age_gender_logged_in_unique
page_get_directions_clicks_by_site_logged_in_unique
page_get_directions_clicks_logged_in_by_city_unique
page_get_directions_clicks_logged_in_by_country_unique
page_impressions_frequency_distribution
page_places_checkin_mobile_unique
page_places_checkin_mobile
page_places_checkins_by_age_gender
page_places_checkins_by_city
page_places_checkins_by_country
page_places_checkins_by_locale
page_positive_feedback_by_type_unique
page_positive_feedback_by_type
page_positive_feedback_unique
page_positive_feedback
page_posts_impressions_frequency_distribution
page_views_by_age_gender_logged_in_unique
page_views_by_city_logged_in_unique
page_views_by_country_logged_in_unique
page_views_by_internal_referer_logged_in_unique
page_views_by_locale_logged_in_unique
page_views_by_profile_tab_logged_in_unique
page_views_by_profile_tab_total
page_views_by_referers_logged_in_unique
page_views_by_site_logged_in_unique
page_views_external_referrals
page_views_logged_in_total
page_views_logged_in_unique
page_views_login_unique
page_views_login
page_views_logout
page_website_clicks_by_age_gender_logged_in_unique
page_website_clicks_by_site_logged_in_unique
page_website_clicks_logged_in_by_city_unique
page_website_clicks_logged_in_by_country_unique
page_website_clicks_logged_in_by_locale_unique
post_activity
post_activity_by_action_type
post_activity_by_action_type_unique
post_activity_unique
post_impressions_fan_paid_unique*
post_impressions_fan_paid*
2021-06-21
The Page impressum field is now available.
2021-03-18
To determine if a Page has been migrated to the new Pages experience, use the new Page has_transitioned_to_new_page_experience field.
2021-03-25
POST /{page-id}/messages
POST /{page-id}/messenger_profile
2021-01-04
Additional endpoints are now available for the new Pages experience.

POST /{album-id}
POST /{canvas-button-id}
POST /{canvas-carousel-id}
POST /{canvas-text-id}
DELETE /{comment-id}/likes
GET /{comment-id}/reactions
GET /{lead-id}
GET /{link-id}/comments
/{media-fingerprint-id}
DELETE /{page-id}/blocked
/{page-id}/copyright_whitelisted_partners
/{page-id}?fields=copyright_whitelisted_ig_partners
GET /{page-id}/crosspost_whitelisted_pages
POST /{page-id}/picture
GET /{page-id}/roles
/{page-id}/settings
GET /{pagepost-id}/to
DELETE /{photo-id}
GET /{photo-id}/likes
GET /{photo-id}/picture
DELETE /{post-id}/likes
POST /{video-id}/thumbnails
2020-10-02
Facebook begins migrating select Pages to the new Pages experience
Available Endpoints for the New Pages Experience
Endpoint	Unavailable Fields
/{comment-id}

/{comment-id}/comments

/{live-video-id}

/{media-fingerprint-id}

/{page-id}/conversations

/{page-id}/copyright_whitelisted_partners

/{page-id}/feed

GET fields:

child_attachments
feed_targeting
scheduled_publish_time
POST fields:

backdated_time_granularity
child_attachments
feed_targeting
multi_share_end_card
multi_share_optimized
published
scheduled_publish_time
/{page-id}/live_videos

/{page-id}/media_fingerprints

/{page-id}/posts

/{page-id}/promotable_posts

GET fields:

child_attachments
feed_targeting
/{page-id}/videos

/{page-id}/videos

GET /{page-name}/feed

GET /{page-name}/posts

/{pagepost-id}

GET fields:

backdated_time
child_attachments
feed_targeting
scheduled_publish_time
/{pagepost-id}/comments

/{pagepost-id}/likes

/{pagepost-id}/reactions

/{post-id}

/{post-id}/comments

/{post-id}/reactions

GET /{user-id}/accounts

/{video-id}

/{video-id}/video_insights

/{video_copyright_rule-id}

On This Page
Changelog
November, 15 2025
September, 16 2024
June 17, 2024
March 14, 2024
December 14, 2023
2021-06-21
2021-03-18
2021-03-25
2021-01-04
2020-10-02
Available Endpoints for the New Pages Experience

   - Allow users to select which Page to post to
   - Handle multiple Pages per user
   - Refresh Page list when user re-authenticates

3. **Post Creation and Management**
   - Use Page Access Token to POST to `/{page-id}/feed`
   - Required parameter: `message`
   - Optional parameters:
     - `link` - For link posts
     - `published` - For unpublished posts (default: true)
     - `scheduled_publish_time` - Unix timestamp for scheduling (10 minutes to 30 days)
     - `targeting` - Geographic targeting (countries, cities)
   - Support scheduled posts (10 minutes to 30 days in future)
   - Support audience targeting by location
   - Publish photos via `/{page-id}/photos` endpoint
   - Publish videos via Video API (requires `publish_video` permission)
   - Update posts via `POST /{page_post_id}` (only posts created by your app)
   - Delete posts via `DELETE /{page_post_id}`
   - Store returned post ID in database
   - Update post status in our system (published/failed)
   - Generate post permalinks: `https://www.facebook.com/{page_post_id}`

4. **Post Verification**
   - After posting, call `GET /{page-id}/feed` to verify
   - Match post ID to confirm success
   - Sync post data (created_time, message) with database
   - Update post status based on verification

5. **Token Management**
   - Monitor token expiration
   - Implement token refresh mechanism
   - Exchange short-lived tokens for long-lived tokens
   - Handle token revocation gracefully
   - Notify users if re-authentication is needed

6. **Rate Limiting**
   - Implement rate limit handling
   - Monitor API call consumption in App Dashboard
   - Queue requests if needed
   - Implement exponential backoff for rate limit errors

7. **Error Handling**
   - Handle API errors gracefully
   - Log API calls for debugging
   - Update post status (published/failed)
   - Handle specific error codes:
     - Invalid access token
     - Permission denied
     - Rate limit exceeded
     - Invalid post content

8. **Page Management Features**
   - Get Page details (about, location, hours, etc.)
   - Update Page information programmatically
   - Get and update Page settings
   - Retrieve Page reviews/ratings
   - Block/unblock users from Page
   - Get list of Page administrators and their tasks
   - Handle Meta's proposed Page changes via webhooks

9. **Comment Management**
   - Comment on Page posts (`POST /{page_post_id}/comments`)
   - Reply to comments (`POST /{comment_id}/comments`)
   - Get all comments on a post (`GET /{page_post_id}/comments`)
   - @Mention users in comments (`@[PSID]` format)
   - Batch @mention multiple users (`@[PSID1,PSID2,PSID3]`)
   - Retrieve commenter PSIDs for @mentions
   - Handle comment pagination
   - Implement comment moderation features

9. **Page Change Management**
   - Get upcoming changes for Pages (`GET /{page-id}/upcoming_changes`)
   - Accept or reject proposed changes (`POST /{proposal-id}`)
   - Handle different change categories (address, hours, website, etc.)
   - Monitor timer status (active, stopped, already_fired)
   - Implement approval workflows for Page changes

10. **Page Search**
   - Implement Page search functionality (`GET /pages/search`)
   - Allow users to search for Pages by keyword
   - Display search results with Page information
   - Use search to find Pages for @mentions
   - Filter Pages by location, verification status
   - Check branded content eligibility

11. **Webhooks (Optional)**
   - Set up webhooks for real-time engagement updates
   - Handle comments and reactions
   - Update engagement metrics in real-time
   - Subscribe to `page_upcoming_change` webhook (for upcoming changes)
   - Subscribe to `page_change_proposal` webhook (for new proposals)
   - Handle webhook actions: pending, accepted_manually, accepted_automatically, rejected_manually
   - Sync with existing engagement simulation service

### Database Schema Considerations

**New Collections/Tables Needed:**

1. **Facebook Pages Collection**
   - `user_id` - Reference to our user
   - `page_id` - Facebook Page ID
   - `page_name` - Page name for display
   - `page_access_token` - Encrypted long-lived token
   - `tasks` - Array of available tasks (ANALYZE, ADVERTISE, MODERATE, CREATE_CONTENT, MANAGE, etc.)
   - `category` - Page category
   - `category_list` - Array of categories
   - `page_details` - Cached Page details (about, location, hours, etc.)
   - `page_settings` - Cached Page settings
   - `created_at` - When connection was established
   - `updated_at` - Last token refresh
   - `is_active` - Whether this connection is active

2. **Page Reviews Collection (Optional)**
   - `page_id` - Reference to Facebook Page
   - `reviewer_psid` - Page-scoped User ID of reviewer
   - `reviewer_name` - Name of reviewer
   - `recommendation_type` - "positive" or "negative"
   - `review_text` - Text content of review
   - `created_time` - When review was created
   - `synced_at` - When we last synced this review

3. **Page Blocked Users Collection (Optional)**
   - `page_id` - Reference to Facebook Page
   - `blocked_psid` - Page-scoped User ID of blocked user
   - `blocked_at` - When user was blocked
   - `blocked_by` - User ID who blocked them

4. **Page Upcoming Changes Collection (Optional)**
   - `page_id` - Reference to Facebook Page
   - `change_id` - ID of the upcoming change
   - `proposal_id` - ID of the proposal (for accept/reject)
   - `category` - Category of change (place_address, page_website, etc.)
   - `current_value` - Current value on Page
   - `proposed_value` - Proposed new value
   - `effective_time` - When change will take effect
   - `timer_status` - active, stopped, already_fired
   - `acceptance_status` - pending, accepted, rejected
   - `change_type` - Type of change (usually knowledge_proposal)
   - `created_at` - When we first received this change
   - `updated_at` - Last update time
   - `action_taken` - Manual action taken (accept/reject/null)
   - `action_taken_at` - When action was taken

5. **Page Comments Collection (Optional)**
   - `page_id` - Reference to Facebook Page
   - `post_id` - Facebook post ID
   - `comment_id` - Facebook comment ID
   - `parent_comment_id` - If this is a reply, ID of parent comment
   - `commenter_psid` - Page-scoped User ID of commenter
   - `commenter_name` - Name of commenter
   - `message` - Comment text content
   - `created_time` - When comment was created
   - `is_page_comment` - Whether comment was made by the Page
   - `mentioned_psids` - Array of PSIDs mentioned in comment
   - `synced_at` - When we last synced this comment
   - `created_at` - When we stored this comment

6. **Page Insights Collection (Optional)**
   - `page_id` - Reference to Facebook Page
   - `metric_name` - Name of the metric
   - `period` - Time period (day, week, days_28, lifetime)
   - `value` - Metric value (number or object)
   - `end_time` - End time for this data point
   - `synced_at` - When we last synced this insight
   - `created_at` - When we stored this insight
   - Index on: page_id, metric_name, period, end_time

7. **Post Insights Collection (Optional)**
   - `post_id` - Facebook post ID
   - `page_id` - Reference to Facebook Page
   - `metric_name` - Name of the metric
   - `period` - Time period (usually lifetime)
   - `value` - Metric value
   - `synced_at` - When we last synced this insight
   - `created_at` - When we stored this insight
   - Index on: post_id, metric_name, period

2. **Update Posts Collection**
   - Add `facebook_post_id` - Store returned post ID from Meta
   - Add `facebook_page_id` - Which Page the post was published to
   - Add `verification_status` - Whether post was verified
   - Add `facebook_created_time` - Actual publish time from Meta
   - Add `scheduled_publish_time` - When post is scheduled to publish (if scheduled)
   - Add `is_scheduled` - Boolean flag for scheduled posts
   - Add `post_type` - Type of post: text, link, photo, video
   - Add `photo_id` - Photo ID (if photo post)
   - Add `targeting` - Geographic targeting object (countries, cities)
   - Add `post_url` - Permalink: `https://www.facebook.com/{page_post_id}`
   - Add `can_update` - Whether post can be updated (only if created by our app)
   - Add `is_deleted` - Whether post was deleted
   - Add `deleted_at` - When post was deleted

### API Version

**Current API Version:** v24.0

**Note:** Meta updates API versions regularly. Always check for latest version and plan for version deprecation.

---

## Get Started - Implementation Guide

### Before You Start - Requirements

**What You Need:**
1. A Facebook Page (can be unpublished or published)
2. Ability to perform the **CREATE_CONTENT** task on the Page
3. A Page access token for the Page
4. The following permissions:
   - `pages_manage_metadata`
   - `pages_manage_posts`
   - `pages_manage_read_engagement`
   - `pages_show_list`

**Best Practices:**
- When testing: Include `access_token` parameter in API calls
- In production: Use the access token class for secure calls
- Never expose access tokens in client-side code

---

### Step 1: Get Your Page ID

**Endpoint:** `GET /user_id/accounts`

**Purpose:** Get a list of IDs and Page access tokens for Facebook Pages on which you can perform a task.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/v24.0/user_id/accounts?access_token=user_access_token"
```

**Alternative Endpoint:** `GET /me/accounts` (uses authenticated user's ID)

**Response Structure:**
```json
{
  "data": [
    {
      "access_token": "page_access_token",
      "category": "Internet Company",
      "category_list": [
        {
          "id": "2256",
          "name": "Internet Company"
        }
      ],
      "name": "Name of this Page",
      "id": "page_id",
      "tasks": [
        "ANALYZE",
        "ADVERTISE",
        "MODERATE",
        "CREATE_CONTENT"
      ]
    }
  ]
}
```

**What to Extract:**
- `id` - Page ID (use for posting)
- `access_token` - Page Access Token (short-lived, needs to be exchanged for long-lived)
- `name` - Page name (for UI display)
- `tasks` - Array of tasks you can perform (must include CREATE_CONTENT)

**Implementation Notes:**
- Store Page ID and Page Access Token in database
- User may have access to multiple Pages - handle all of them
- The access_token from this response is short-lived - exchange it for a long-lived token

---

### Step 2: Publish a Post

**Endpoint:** `POST /page_id/feed`

**Purpose:** Publish a post to the Page (immediately or scheduled).

**Requirements:**
- **Permissions:**
  - `pages_manage_engagement` - Manage engagement
  - `pages_manage_posts` - Manage posts
  - `pages_read_engagement` - Read engagement
  - `pages_read_user_engagement` - Read user engagement
  - `publish_video` - Required if publishing videos
- **Tasks:**
  - **CREATE_CONTENT** - Required for creating posts
  - **MANAGE** - Required for managing posts
  - **MODERATE** - Required for moderation
- **Features (if user doesn't own/manage Page):**
  - **Page Public Content Access** - Required if using User access token

**Request Example (Immediate Post):**
```bash
curl -X POST "https://graph.facebook.com/v24.0/page_id/feed" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_message_text",
           "access_token": "page_access_token"
         }'
```

**Request Example (Scheduled Post):**
```bash
curl -X POST "https://graph.facebook.com/v24.0/page_id/feed" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_message_text",
           "link": "your_url",
           "published": "false",
           "scheduled_publish_time": "unix_time_stamp_of_a_future_date",
           "access_token": "page_access_token"
         }'
```

**Required Parameters:**
- `message` - The text content of your post
- `access_token` - Page Access Token (not User Access Token)

**Optional Parameters:**
- `link` - URL to share (for link posts)
- `published` - Boolean (true/false):
  - `true` - Publish immediately (default)
  - `false` - Publish later (requires `scheduled_publish_time`)
- `scheduled_publish_time` - When to publish the post (required if `published: false`)

**Scheduled Publish Time Formats:**
1. **Unix timestamp (in seconds)** - e.g., `1530432000`
2. **ISO 8601 timestamp string** - e.g., `2018-09-01T10:15:30+01:00`
3. **PHP strtotime() compatible string** - e.g., `+2 weeks`, `tomorrow`

**Scheduling Constraints:**
- **Minimum delay:** 10 minutes from the time of API request
- **Maximum delay:** 30 days from the time of API request
- **Note:** If using relative date strings (strtotime), read the `scheduled_publish_time` back after creation to verify it's correct

**Success Response:**
```json
{
  "id": "page_post_id"
}
```

**Response Contains:**
- `id` - The post ID (store this for tracking and verification)

**Important Notes:**
- Post is published **immediately** unless `published: false` or `scheduled_publish_time` is set
- For scheduled posts, use `scheduled_publish_time` parameter with `published: false`
- Store the returned post ID in your database for tracking
- Verify scheduled time by reading the post back after creation

---

#### Add Audience Targeting

**Purpose:** Limit who can see a Page post by geographic location.

**Request Example with Targeting:**
```bash
curl -X POST "https://graph.facebook.com/v24.0/page_id/feed" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_message_text",
           "targeting": {
             "geo_locations": {
               "countries": ["CA"],
               "cities": [
                 {
                   "key": "296875",
                   "name": "Toronto"
                 }
               ]
             }
           },
           "access_token": "page_access_token"
         }'
```

**Alternative Parameter:**
- `feed_targeting.geo_locations` - Alternative to `targeting.geo_locations`

**Targeting Parameters:**
- `targeting.geo_locations.countries` - Array of country codes (e.g., `["CA", "US"]`)
- `targeting.geo_locations.cities` - Array of city objects with `key` and `name`

**Troubleshooting:**
- **Error:** "Some of your locations overlap. Try removing a location."
- **Cause:** Using both a country and a region within that country
- **Solution:** Target either the region OR the country, not both

**Use Cases:**
- Target posts to specific countries
- Target posts to specific cities
- Regional marketing campaigns
- Location-based content

---

#### Publish Media Posts

##### Publish a Photo

**Endpoint:** `POST /page_id/photos`

**Purpose:** Publish a photo to a Page.

**Request Example:**
```bash
curl -X POST "https://graph.facebook.com/v24.0/page_id/photos" \
     -H "Content-Type: application/json" \
     -d '{
           "url": "path_to_photo",
           "message": "optional_caption",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `url` - URL or path to the photo (required)
- `message` - Optional caption for the photo
- `access_token` - Page access token (required)

**Success Response:**
```json
{
  "id": "photo_id",
  "post_id": "page_post_id"
}
```

**Response Contains:**
- `id` - Photo ID
- `post_id` - Post ID (use this to track the post)

**Use Cases:**
- Share images on Page
- Photo galleries
- Visual content marketing

##### Publish a Video

**Endpoint:** See Video API documentation

**Purpose:** Publish a video to a Page.

**Note:** Video publishing requires the Video API. See Meta's Video API documentation for details.

**Requirements:**
- `publish_video` permission

**Use Cases:**
- Share videos on Page
- Video marketing
- Live streaming

---

#### Get Posts

**Endpoint:** `GET /page_id/feed`

**Purpose:** Get a list of Page posts.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/v24.0/page_id/feed?access_token=page_access_token"
```

**Success Response:**
```json
{
  "data": [
    {
      "created_time": "2019-01-02T18:31:28+0000",
      "message": "This is my test post on my Page.",
      "id": "page_post_id"
    }
  ],
  "paging": {
    "cursors": {
      "before": "...",
      "after": "..."
    }
  }
}
```

**Response Fields:**
- `id` - Post ID
- `message` - Post text content
- `created_time` - When post was created (ISO 8601 format)
- `paging` - Pagination cursors for retrieving more posts

**Limitations:**
- **Live Videos:** If a Page post contains an expired live video, you can get some post fields but not video-related fields. The video has its own privacy rules. If the video has expired, you must be the page admin to view its information.
- **Message CTA:** Posts with message CTAs cannot be accessed using another Page's access token since pages cannot message other pages. However, publicly shared Page posts can be accessed with any access token if your app has been approved for the Page Public Content Access Feature.

**Use Cases:**
- Retrieve all posts from a Page
- Display posts in UI
- Sync posts with database
- Monitor Page activity

---

#### Update a Post

**Endpoint:** `POST /page_post_id`

**Purpose:** Update a Page post (change message, link, etc.).

**Request Example:**
```bash
curl -X POST "https://graph.facebook.com/v24.0/page_post_id" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "I am updating my Page post",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `message` - Updated message text
- `link` - Updated link (if applicable)
- `access_token` - Page access token (required)

**Success Response:**
```json
{
  "success": true
}
```

**Limitations:**
- **Important:** An app can only update a Page post if the post was made using that app.
- Cannot update posts created by other apps or manually on Facebook

**Use Cases:**
- Edit post content
- Fix typos or errors
- Update links
- Modify post content before scheduled publish time

---

#### Delete a Post

**Endpoint:** `DELETE /page_post_id`

**Purpose:** Delete a Page post.

**Request Example:**
```bash
curl -i -X DELETE "https://graph.facebook.com/v24.0/page_post_id?access_token=page_access_token"
```

**Success Response:**
```json
{
  "success": true
}
```

**Use Cases:**
- Remove posts from Page
- Clean up old content
- Delete posts with errors
- Content moderation

---

#### Page Post URLs

**Permalink Format:**
```
https://www.facebook.com/page_post_id
```

**Use Cases:**
- Generate shareable links to posts
- Direct users to specific posts
- Track post URLs in database

---

### Step 3: Verify Your Post

**Endpoint:** `GET /page_id/feed`

**Purpose:** Verify that the post was published to your Page.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/v24.0/page_id/feed?access_token=page_access_token"
```

**Success Response:**
```json
{
  "data": [
    {
      "created_time": "2020-03-25T17:33:34+0000",
      "message": "Hello World!",
      "id": "422575694827569_917077345377399"
    }
  ]
}
```

**Response Contains:**
- `id` - Post ID
- `message` - Post content
- `created_time` - When the post was created (ISO 8601 format)

**Use Cases:**
- Verify post was successfully published
- Retrieve post details after creation
- Sync post data with your database

---

### Using Graph Explorer (Testing Tool)

**Graph Explorer** is a UI tool for testing Facebook APIs without writing code.

**Requirements:**
- Facebook App ID

**Step 1: Get Your Page ID**
1. Select permissions: `pages_manage_metadata`, `pages_manage_posts`, `pages_manage_read_engagement`, `pages_show_list`
2. Set GET request to `/me/accounts` endpoint
3. Click Submit
4. Click on the Page ID to move it to the query box

**Step 2: Post as a Page**
1. Under "User or Page" dropdown, select the Page access token
2. Set method to POST
3. Set endpoint to `/{page-id}/feed`
4. Add parameter: `message` = your post text
5. Click Submit
6. Note the returned post ID

**Step 3: Verify Your Post**
1. Send GET request to `/{page-id}/feed`
2. View the created post details

---

## Get Page Insights

This section explains how to get metrics and analytics for your Facebook Pages, including Page-level metrics, post-level metrics, and video ad break impressions.

### Before You Start - Requirements

**Required Permissions:**
- `pages_read_engagement` - Read engagement data
- `read_insights` - Read insights data

**Required Task:**
- **ANALYZE** task - The person requesting the token must be able to perform the ANALYZE task on the Page

**Access Token:**
- Page Access Token (required)

### Important Limitations

**Data Retention:**
- **Public Pages:** Metric data is stored for **2 years**
- **Unpublished Pages:** Metric data is stored for only **5 days**

**Date Range Queries:**
- When viewing daily metrics with `since` and `until`:
  - The first `end_time` value will be the date specified by `since` plus 1 day
  - This ensures the `since` date data is included
  - Example: If `since` is January 1, 2018, the `end_time` will be January 2, 2018 at 8:00 GMT

**Deprecated Metrics:**
- **November 15, 2025:** Multiple Page Insights metrics will be deprecated (see Deprecated Metrics section below)
- **March 14, 2024:** Multiple Page Insights metrics were deprecated (see Deprecated Metrics section below)
- **November 1, 2023:** Additional metrics were deprecated
- The API returns an invalid metric error (code 100) when calling deprecated metrics
- **Action Required:** Replace deprecated metrics with alternatives before deprecation dates
- See "Deprecated Facebook Page Insights Metrics" section for complete list and alternatives

---

### Get a Single Metric

**Endpoint:** `GET /{page-id}/insights/{metric-name}`

**Purpose:** Get a specific metric for a Page.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-id}/insights/page_impressions_unique?access_token={page-access-token}"
```

**Response Structure:**
```json
{
  "data": [
    {
      "name": "page_impressions_unique",
      "period": "day",
      "values": [
        {
          "value": 66226,
          "end_time": "2020-03-10T07:00:00+0000"
        },
        {
          "value": 78037,
          "end_time": "2020-03-11T07:00:00+0000"
        }
      ],
      "title": "Daily Total Reach",
      "description": "Daily: The number of people who had any content from your Page or about your Page enter their screen. This includes posts, check-ins, ads, social information from people who interact with your Page and more. (Unique Users)",
      "id": "{page-id}/insights/page_impressions_unique/day"
    },
    {
      "name": "page_impressions_unique",
      "period": "week",
      "values": [
        {
          "value": 202229,
          "end_time": "2020-03-10T07:00:00+0000"
        }
      ],
      "title": "Weekly Total Reach",
      "description": "Weekly: The number of people who had any content from your Page or about your Page enter their screen...",
      "id": "{page-id}/insights/page_impressions_unique/week"
    },
    {
      "name": "page_impressions_unique",
      "period": "days_28",
      "values": [
        {
          "value": 427380,
          "end_time": "2020-03-10T07:00:00+0000"
        }
      ],
      "title": "28 Days Total Reach",
      "description": "28 Days: The number of people who had any content from your Page...",
      "id": "{page-id}/insights/page_impressions_unique/days_28"
    }
  ],
  "paging": {
    "previous": "...",
    "next": "..."
  }
}
```

**Response Fields:**
- `name` - Metric name
- `period` - Time period: `day`, `week`, `days_28`, `lifetime`
- `values` - Array of metric values with:
  - `value` - The metric value (number or object)
  - `end_time` - End time for this data point (ISO 8601 format)
- `title` - Human-readable title
- `description` - Detailed description of the metric
- `id` - Unique identifier for this metric/period combination
- `paging` - Pagination cursors

**Available Periods:**
- `day` - Daily metrics
- `week` - Weekly metrics
- `days_28` - 28-day rolling metrics
- `lifetime` - Lifetime metrics (for posts)

**Use Cases:**
- Get specific Page metrics
- Track Page performance over time
- Display analytics in dashboard

---

### Get Multiple Metrics

**Endpoint:** `GET /{page-id}/insights`

**Purpose:** Get multiple metrics for a Page in a single request.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-id}/insights?metric=page_impressions_unique,page_impressions_paid&access_token={page-access-token}"
```

**Parameters:**
- `metric` - Comma-separated list of metric names (required)
- `period` - Optional: Filter by period (day, week, days_28, lifetime)
- `since` - Optional: Start date (Unix timestamp or date string)
- `until` - Optional: End date (Unix timestamp or date string)
- `access_token` - Page access token (required)

**Response Structure:**
```json
{
  "data": [
    {
      "name": "page_impressions_unique",
      "period": "day",
      "values": [
        {
          "value": 60,
          "end_time": "2024-03-11T07:00:00+0000"
        },
        {
          "value": 50,
          "end_time": "2024-03-12T07:00:00+0000"
        }
      ],
      "title": "Daily Total Reach",
      "description": "Daily: The number of people who had any content from your Page...",
      "id": "PAGE_ID/insights/page_impressions_unique/day"
    },
    {
      "name": "page_impressions_paid",
      "period": "day",
      "values": [
        {
          "value": 8,
          "end_time": "2024-03-11T07:00:00+0000"
        }
      ],
      "title": "Daily Paid Impressions",
      "description": "Daily: The number of times any post or story content from your Page...",
      "id": "PAGE_ID/insights/page_impressions_paid/day"
    }
  ]
}
```

**Response Notes:**
- Returns all requested metrics
- Each metric includes all available periods (day, week, days_28)
- Use `period` parameter to filter to specific periods
- Supports pagination for large datasets

**Use Cases:**
- Get comprehensive Page analytics
- Compare multiple metrics
- Build analytics dashboards
- Track Page performance

---

### Get Metrics of a Page Post

**Endpoint:** `GET /{page-post-id}/insights`

**Purpose:** Get metrics for a specific Page post.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-post-id}/insights?metric=post_reactions_like_total,post_reactions_love_total,post_reactions_wow_total&access_token={page-access-token}"
```

**Parameters:**
- `metric` - Comma-separated list of post metric names (required)
- `period` - Optional: Usually `lifetime` for posts
- `access_token` - Page access token (required)

**Response Structure:**
```json
{
  "data": [
    {
      "name": "post_reactions_like_total",
      "period": "lifetime",
      "values": [
        {
          "value": 226
        }
      ],
      "title": "Lifetime Total Like Reactions of a post.",
      "description": "Lifetime: Total like reactions of a post.",
      "id": "{page-post-id}/insights/post_reactions_like_total/lifetime"
    },
    {
      "name": "post_reactions_love_total",
      "period": "lifetime",
      "values": [
        {
          "value": 17
        }
      ],
      "title": "Lifetime Total Love Reactions of a post.",
      "description": "Lifetime: Total love reactions of a post.",
      "id": "{page-post-id}/insights/post_reactions_love_total/lifetime"
    },
    {
      "name": "post_reactions_wow_total",
      "period": "lifetime",
      "values": [
        {
          "value": 1
        }
      ],
      "title": "Lifetime Total wow Reactions of a post.",
      "description": "Lifetime: Total wow Reactions of a post.",
      "id": "{page-post-id}/insights/post_reactions_wow_total/lifetime"
    }
  ],
  "paging": {
    "previous": "...",
    "next": "..."
  }
}
```

**Response Fields:**
- Similar structure to Page insights
- `period` is usually `lifetime` for posts
- `values` may not have `end_time` for lifetime metrics
- `value` contains the metric value

**Common Post Metrics:**
- `post_reactions_like_total` - Total like reactions
- `post_reactions_love_total` - Total love reactions
- `post_reactions_wow_total` - Total wow reactions
- `post_reactions_haha_total` - Total haha reactions
- `post_reactions_sorry_total` - Total sorry reactions
- `post_reactions_anger_total` - Total anger reactions
- `post_impressions` - Post impressions
- `post_engaged_users` - Engaged users
- And many more (see Insights Reference)

**Use Cases:**
- Track individual post performance
- Analyze post engagement
- Compare post metrics
- Identify top-performing posts

---

### Get Video Ad Breaks Impressions

#### Page-Level Video Ad Breaks

**Endpoint:** `GET /{page-id}/insights`

**Purpose:** Get daily Video Ad Breaks impressions for a Page.

**Additional Requirements:**
- Person requesting Page access token must be able to access **monetization insights**

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-id}/insights?metric=page_daily_video_ad_break_ad_impressions_by_crosspost_status&period=day&since=2017-12-10&until=2017-12-14&access_token={page-access-token}"
```

**Parameters:**
- `metric` - `page_daily_video_ad_break_ad_impressions_by_crosspost_status`
- `period` - `day` (required)
- `since` - Start date
- `until` - End date
- `access_token` - Page access token

**Response Structure:**
```json
{
  "data": [
    {
      "name": "page_daily_video_ad_breaks_ad_impressions_by_crosspost_status",
      "period": "day",
      "values": [
        {
          "value": {
            "crossposted": 27584,
            "owned": 692730
          },
          "end_time": "2017-12-11T08:00:00+0000"
        },
        {
          "value": {
            "owned": 757456,
            "crossposted": 20593
          },
          "end_time": "2017-12-12T08:00:00+0000"
        }
      ],
      "title": "Daily page level videos ad impression",
      "description": "Number of times an ad was shown during ad breaks in your Page's videos, by distribution type (page_owned and crossposted).",
      "id": "{page-id}/insights/page_daily_video_ad_break_ad_impressions_by_crosspost_status/day"
    }
  ]
}
```

**Response Fields:**
- `value` - Object with:
  - `crossposted` - Impressions from crossposted videos
  - `owned` - Impressions from owned videos
- `end_time` - Date for this data point

**Use Cases:**
- Track video monetization
- Analyze ad break performance
- Compare crossposted vs owned videos

#### Post-Level Video Ad Breaks (Daily)

**Endpoint:** `GET /{page-post-id}/insights`

**Purpose:** Get daily Video Ad Break impressions for a specific Page post.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-post-id}/insights?metric=post_video_ad_break_ad_impressions&period=day&since=2017-12-10&until=2017-12-14&access_token={page-access-token}"
```

**Parameters:**
- `metric` - `post_video_ad_break_ad_impressions`
- `period` - `day` (required)
- `since` - Start date
- `until` - End date
- `access_token` - Page access token

**Response Structure:**
```json
{
  "data": [
    {
      "name": "total_video_ad_break_ad_impressions",
      "period": "day",
      "values": [
        {
          "value": 2612,
          "end_time": "2017-12-11T08:00:00+0000"
        },
        {
          "value": 1038,
          "end_time": "2017-12-12T08:00:00+0000"
        }
      ],
      "title": "Daily Video Ad Break Ad Impressions",
      "description": "Number of times an ad was shown during your video ad breaks.",
      "id": "{video-id}/video_insights/total_video_ad_break_ad_impressions/day"
    }
  ]
}
```

**Response Fields:**
- `value` - Number of impressions (not an object for post-level)
- `end_time` - Date for this data point

#### Post-Level Video Ad Breaks (Lifetime)

**Endpoint:** `GET /{page-post-id}/insights`

**Purpose:** Get lifetime Video Ad Break impressions for a specific Page post.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-post-id}/insights?metric=post_video_ad_break_ad_impressions&period=lifetime&access_token={page-access-token}"
```

**Response Structure:**
```json
{
  "data": [
    {
      "name": "total_video_ad_break_ad_impressions",
      "period": "lifetime",
      "values": [
        {
          "value": 55468
        }
      ],
      "title": "Lifetime Video Ad Break Ad Impressions",
      "description": "Number of times an ad was shown during your video ad breaks.",
      "id": "{video-id}/video_insights/total_video_ad_break_ad_impressions/lifetime"
    }
  ]
}
```

**Response Fields:**
- `value` - Total lifetime impressions (number)
- No `end_time` for lifetime metrics

---

### Deprecated Facebook Page Insights Metrics

**Important:** Meta periodically deprecates metrics. The API will return an invalid metric error when calling deprecated metrics. Always check for deprecated metrics before implementation.

---

#### Deprecated on November 15, 2025

The following metrics were deprecated on **November 15, 2025** for all API versions:

**Page Fans Metrics:**
- `page_fans` → **Alternative:** `page_follows`
- `page_fans_locale` → **No direct alternative**
- `page_fans_city` → **Alternative:** `page_follows_city`
- `page_fans_country` → **Alternative:** `page_follows_country`
- `page_fan_adds` → **No direct alternative**
- `page_fan_adds_unique` → **No direct alternative**
- `page_fan_removes` → **No direct alternative**
- `page_fan_removes_unique` → **No direct alternative**

**Page Impressions Metrics:**
- `page_impressions` → **Alternative:** `page_media_view`
- `page_impressions_paid` → **Alternative:** `page_media_view` with `is_from_ads` breakdown
- `page_impressions_viral` → **No direct alternative**
- `page_impressions_nonviral` → **No direct alternative**

**Post Impressions Metrics:**
- `post_impressions` → **Alternative:** `post_media_view`
- `post_impressions_paid` → **Alternative:** `post_media_view` with `is_from_ads` breakdown
- `post_impressions_fan` → **Alternative:** `post_media_view` with `is_from_followers` breakdown
- `post_impressions_organic` → **Alternative:** `post_media_view` with `is_from_ads` breakdown
- `post_impressions_viral` → **No direct alternative**
- `post_impressions_nonviral` → **No direct alternative**

**Action Required:**
- Replace deprecated metrics with alternatives before November 15, 2025
- Update code to use new metric names
- Test alternative metrics to ensure they provide needed data
- Update documentation and dashboards

---

#### Deprecated on March 14, 2024

The following metrics were deprecated on **March 14, 2024** for all API versions:

**Page Call Phone Clicks:**
- `page_call_phone_clicks_by_age_gender_logged_in_unique`
- `page_call_phone_clicks_by_site_logged_in_unique`
- `page_call_phone_clicks_logged_in_by_city_unique`
- `page_call_phone_clicks_logged_in_by_country_unique`
- `page_call_phone_clicks_logged_in_by_locale_unique`

**Page Content Activity:**
- `page_consumptions`
- `page_content_activity`
- `page_content_activity_by_action_type`
- `page_content_activity_by_action_type_unique`
- `page_content_activity_by_age_gender_unique`
- `page_content_activity_by_city_unique`
- `page_content_activity_by_country_unique`
- `page_content_activity_by_locale_unique`
- `page_content_activity_unique`

**Page CTA Clicks:**
- `page_cta_clicks_by_age_gender_logged_in_unique`
- `page_cta_clicks_by_site_logged_in_unique`
- `page_cta_clicks_logged_in_by_city_unique`
- `page_cta_clicks_logged_in_by_country_unique`
- `page_cta_clicks_logged_in_by_locale_unique`

**Page Follows/Unfollows:**
- `page_daily_follows_by_source_unique`
- `page_daily_unfollows_by_source_unique`

**Page Fans (Old Metrics):**
- `page_engaged_users`
- `page_fans_by_like_source_unique`
- `page_fans_by_like_source`
- `page_fans_by_unlike_source_unique`
- `page_fans_by_unlike_source`
- `page_fans_gender_age`
- `page_follows_gender_age`
- `page_follows_locale`

**Page Get Directions Clicks:**
- `page_get_directions_clicks_by_age_gender_logged_in_unique`
- `page_get_directions_clicks_by_site_logged_in_unique`
- `page_get_directions_clicks_logged_in_by_city_unique`
- `page_get_directions_clicks_logged_in_by_country_unique`
- `page_get_directions_clicks_logged_in_by_country_unique`

**Page Impressions:**
- `page_impressions_frequency_distribution`

**Page Places/Check-ins:**
- `page_places_checkin_mobile_unique`
- `page_places_checkin_mobile`
- `page_places_checkins_by_age_gender`
- `page_places_checkins_by_city`
- `page_places_checkins_by_country`
- `page_places_checkins_by_locale`

**Page Positive Feedback:**
- `page_positive_feedback_by_type_unique`
- `page_positive_feedback_by_type`
- `page_positive_feedback_unique`
- `page_positive_feedback`

**Page Posts Impressions:**
- `page_posts_impressions_frequency_distribution`

**Page Views:**
- `page_views_by_age_gender_logged_in_unique`
- `page_views_by_city_logged_in_unique`
- `page_views_by_country_logged_in_unique`
- `page_views_by_internal_referer_logged_in_unique`
- `page_views_by_locale_logged_in_unique`
- `page_views_by_profile_tab_logged_in_unique`
- `page_views_by_profile_tab_total`
- `page_views_by_referers_logged_in_unique`
- `page_views_by_site_logged_in_unique`
- `page_views_external_referrals`
- `page_views_logged_in_total`
- `page_views_logged_in_unique`
- `page_views_login_unique`
- `page_views_login`
- `page_views_logout`

**Page Website Clicks:**
- `page_website_clicks_by_age_gender_logged_in_unique`
- `page_website_clicks_by_site_logged_in_unique`
- `page_website_clicks_logged_in_by_city_unique`
- `page_website_clicks_logged_in_by_country_unique`
- `page_website_clicks_logged_in_by_locale_unique`

**Post Activity:**
- `post_activity`
- `post_activity_unique`
- `post_impressions_fan_paid_unique`
- `post_impressions_fan_paid`

**Note:** Most of these metrics have **no direct alternatives**. You may need to use different metrics or approaches to get similar data.

---

### Common Error Codes

| Error Code | Error Message | Description |
|------------|---------------|-------------|
| **None** | Empty dataset returned | No data available for the requested metric/date range |
| **Permission Error** | "You need the read_insights permission" | Missing `read_insights` permission |
| **100** | "(#100) The value must be a valid insights metric" | Invalid metric name (spelling, syntax issue, or **deprecated metric**) |
| **3001** (subcode: 1504028) | "No metric was specified to be fetched. Please specify one or more metrics to be fetched and try again." | Missing `metric` parameter or empty metric list |

**Error Handling:**
- **Check if metric is deprecated** - Returns invalid metric error (code 100)
- Verify permissions are granted
- Ensure metric name is spelled correctly
- Always include at least one metric in the request
- **Before November 15, 2025:** Replace deprecated metrics with alternatives
- **After March 14, 2024:** Do not use metrics from the March 2024 deprecation list

**Migration Strategy:**
1. Audit your codebase for deprecated metrics
2. Identify alternatives for each deprecated metric
3. Update API calls to use new metrics
4. Test new metrics to ensure data accuracy
5. Update dashboards and reports
6. Monitor for new deprecations

---

### Insights Integration Points

**What We Need to Implement:**

1. **Page-Level Insights**
   - Get single metric: `GET /{page-id}/insights/{metric-name}`
   - Get multiple metrics: `GET /{page-id}/insights?metric=metric1,metric2`
   - Support date ranges with `since` and `until`
   - Handle different periods (day, week, days_28, lifetime)

2. **Post-Level Insights**
   - Get post metrics: `GET /{page-post-id}/insights`
   - Track post reactions (like, love, wow, etc.)
   - Track post impressions and engagement
   - Store post insights in database

3. **Video Ad Breaks**
   - Get Page-level video ad break impressions
   - Get post-level video ad break impressions (daily and lifetime)
   - Requires monetization insights access
   - Track video monetization performance

4. **Data Management**
   - Cache insights data (public Pages: 2 years, unpublished: 5 days)
   - Handle date range queries correctly (since + 1 day for end_time)
   - Store insights in database for historical tracking
   - Sync with existing analytics service

5. **Error Handling**
   - Handle deprecated metrics gracefully
   - Check for permission errors
   - Validate metric names
   - Handle empty datasets
   - **Critical:** Check deprecated metrics list before using any metric
   - Replace deprecated metrics with alternatives
   - Implement metric validation to prevent using deprecated metrics
   - Monitor for new deprecation announcements

6. **Deprecated Metrics Management**
   - Audit codebase for deprecated metrics
   - Replace `page_fans` with `page_follows` (before Nov 15, 2025)
   - Replace `page_impressions` with `page_media_view` (before Nov 15, 2025)
   - Replace `post_impressions` with `post_media_view` (before Nov 15, 2025)
   - Update all metric references in code
   - Test alternative metrics to ensure data accuracy
   - Update dashboards and reports

---

## Search for a Page

This section explains how to search for Facebook Pages to find information including names, locations, and more. Use this to find Pages to @mention, find Page locations, and tag Pages for branded content.

### Before You Start - Requirements

**Access Token Options:**

1. **User Access Token** (if app user is logged into Facebook)
   - User access token
   - App secret

2. **App Access Token** (if app user is NOT logged into Facebook)
   - **Page Public Metadata Access** feature - For searching public Page information
   - **Page Public Content Access** feature - For competitive analysis

**Use Cases:**
- Find Pages to @mention in comments
- Find Page locations
- Tag Pages to show branded content
- Search for competitor Pages
- Discover Pages by name or location

---

### Search for Pages

**Endpoint:** `GET /pages/search`

**Purpose:** Search for Facebook Pages by keyword or search term.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/pages/search?q=Facebook&fields=id,name,location,link&access_token={access-token}"
```

**Parameters:**
- `q` - Search query/keyword (required) - e.g., "Facebook", "Coffee Shop", "Restaurant"
- `fields` - Comma-separated list of fields to return (optional)
- `access_token` - User access token or App access token (required)

**Available Fields:**
- `id` - Page ID
- `name` - Page name
- `location` - Physical location (city, country, coordinates, etc.)
- `link` - Link to the Facebook Page
- `is_eligible_for_branded_content` - Whether Page can post branded content
- `is_unclaimed` - Whether Page is unclaimed
- `verification_status` - Verification status (blue_verified or not_verified)

**Response Structure:**
```json
{
  "data": [
    {
      "id": "309968765748101",
      "name": "Facebook HQ",
      "location": {
        "city": "Menlo Park",
        "country": "United States",
        "latitude": 37.483183,
        "longitude": -122.149999,
        "state": "CA",
        "street": "1 Hacker Way",
        "zip": "94025"
      },
      "link": "https://www.facebook.com/Facebook-HQ-166793820034304/"
    },
    {
      "id": "194776097220801",
      "name": "Facebook Seattle",
      "location": {
        "city": "Seattle",
        "country": "United States",
        "latitude": 47.628293260721,
        "longitude": -122.34263420105,
        "state": "WA",
        "street": "1101 Dexter Ave N",
        "zip": "98109"
      },
      "link": "https://www.facebook.com/fbseattle/"
    }
  ]
}
```

**Response Fields:**

| Field Name | Type | Description |
|------------|------|-------------|
| `id` | int | The ID of the Facebook Page |
| `name` | string | The name of the Facebook Page |
| `location` | object | Physical location of the business (if applicable) |
| `location.city` | string | City name |
| `location.country` | string | Country name |
| `location.state` | string | State/province |
| `location.street` | string | Street address |
| `location.zip` | string | ZIP/postal code |
| `location.latitude` | number | Latitude coordinate |
| `location.longitude` | number | Longitude coordinate |
| `link` | uri | The link to the Facebook Page |
| `is_eligible_for_branded_content` | boolean | Whether Page is eligible to post branded content |
| `is_unclaimed` | boolean | Whether Page is unclaimed (true) or claimed (false) |
| `verification_status` | string | Verification status: `blue_verified` or `not_verified` |

**Use Cases:**
- Find Pages by name or keyword
- Discover Pages by location
- Find Pages to @mention in comments
- Search for competitor Pages
- Find Pages for branded content partnerships
- Verify Page information before tagging

---

### Limitations

1. **Deprecated Endpoint:**
   - `GET /search?type=place` is deprecated in v8.0+ and all versions after Nov. 2, 2020
   - Use `/pages/search` instead

2. **Profile Picture:**
   - This endpoint does **not** return a Page's profile picture
   - Use the Page Reference endpoint to get profile picture

3. **Alias-based Searches:**
   - Alias-based searches are not strongly supported
   - May not return Pages with low fan following
   - Use name-based searches for better results

4. **Search Quality:**
   - Search results depend on Page popularity and relevance
   - May not return all matching Pages
   - Results are ranked by relevance

---

### Integration Points for Our Application

**What We Need to Implement:**

1. **Page Search Functionality**
   - Implement search endpoint: `GET /pages/search`
   - Support keyword-based searches
   - Allow users to search for Pages to @mention
   - Display search results with Page information

2. **Search Results Display**
   - Show Page name, location, verification status
   - Display Page link
   - Show branded content eligibility
   - Allow selection of Pages from search results

3. **@Mention Integration**
   - Use search to find Pages to @mention
   - Store Page IDs from search for @mention functionality
   - Validate Page IDs before @mentioning

4. **Location-based Search**
   - Filter search results by location
   - Use location data for geographic targeting
   - Display Pages on maps using coordinates

5. **Branded Content**
   - Check `is_eligible_for_branded_content` field
   - Filter Pages eligible for branded content
   - Use for branded content partnerships

---

## Manage a Facebook Page

This section covers advanced Page management operations including getting Page details, managing settings, handling reviews, and more.

### Before You Start - Additional Permissions

**Required Permissions for Page Management:**
- `pages_manage_engagement` - Manage engagement on Page
- `pages_manage_metadata` - Manage Page metadata
- `pages_manage_posts` - Manage posts on Page
- `pages_read_engagement` - Read engagement data
- `pages_read_user_engagement` - Read user engagement
- `pages_show_list` - List user's Pages
- `publish_video` - Required if publishing videos to Page
- `business_management` - Required if using business system user

**Required Tasks:**
- User must be able to perform **CREATE_CONTENT**, **MANAGE**, and/or **MODERATE** tasks on the Page

---

### 1. Get Your Pages (Enhanced)

**Endpoint:** `GET /user_id/accounts`

**Purpose:** Get comprehensive information about all Pages you can manage, including tasks and access tokens.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/user_id/accounts?access_token=user_access_token"
```

**Response Structure:**
```json
{
  "data": [
    {
      "access_token": "{page-access-token}",
      "category": "Internet Company",
      "category_list": [
        {
          "id": "2256",
          "name": "Internet Company"
        }
      ],
      "name": "Facebook for Developers",
      "id": "{page-id}",
      "tasks": [
        "ANALYZE",
        "ADVERTISE",
        "MODERATE",
        "CREATE_CONTENT"
      ]
    },
    {
      "access_token": "{another-page-access-token}",
      "category": "Blogger",
      "category_list": [
        {
          "id": "361282040719868",
          "name": "Blogger"
        }
      ],
      "name": "My Outlandish Stories",
      "id": "{another-page-id}",
      "tasks": [
        "ANALYZE",
        "ADVERTISE",
        "MODERATE",
        "CREATE_CONTENT",
        "MANAGE"
      ]
    }
  ]
}
```

**Response Fields:**
- `access_token` - Short-lived Page Access Token
- `id` - Page ID
- `name` - Page name
- `category` - Primary category
- `category_list` - Array of categories with IDs
- `tasks` - Array of tasks you can perform (ANALYZE, ADVERTISE, MODERATE, CREATE_CONTENT, MANAGE, etc.)

**Use Cases:**
- List all Pages user can manage
- Check available tasks for each Page
- Get Page access tokens for API calls
- Display Pages in UI for user selection

---

### 2. Get Tasks for Others

**Endpoint:** `GET /page_id/roles`

**Purpose:** Get list of people who can perform tasks on a Page and their assigned tasks. Requires MANAGE task permission.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/page_id/roles?access_token=page_access_token"
```

**Response Structure:**
```json
{
  "data": [
    {
      "name": "Person One",
      "id": "page_scoped_id_for_one",
      "tasks": [
        "ANALYZE"
      ]
    },
    {
      "name": "Person Two",
      "id": "page_scoped_id_for_two",
      "tasks": [
        "ANALYZE",
        "ADVERTISE",
        "MODERATE",
        "CREATE_CONTENT",
        "MANAGE"
      ]
    }
  ]
}
```

**Response Fields:**
- `name` - Person's name
- `id` - Page-scoped User ID (PSID)
- `tasks` - Array of tasks this person can perform

**Use Cases:**
- View Page administrators and their permissions
- Audit who has access to the Page
- Manage team access to Pages

---

### 3. Page Details

#### Get Page Details

**Endpoint:** `GET /page_id`

**Purpose:** Get detailed information about a Page (about, email, hours, location, etc.)

**Requirements:**
- Must have **MANAGE** task, OR
- App must be approved for **Page Public Content Access** feature (can use User access token)

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/page_id?fields=about,attire,bio,location,parking,hours,emails,website&access_token=page_access_token"
```

**Available Fields:**
- `about` - Page description
- `attire` - Dress code
- `bio` - Biography
- `location` - Physical location
- `parking` - Parking information
- `hours` - Business hours
- `emails` - Contact emails
- `website` - Website URL
- And many more (see Page Reference)

**Response Notes:**
- If a field is not returned, the Page doesn't have that value set
- Only requested fields are returned
- Use `fields` parameter to specify which fields to retrieve

**Use Cases:**
- Display Page information in UI
- Sync Page details with your database
- Verify Page information

#### Update Page Details

**Endpoint:** `POST /page_id`

**Purpose:** Update Page details such as about, description, etc.

**Requirements:**
- Must have **MANAGE** task
- Use Page access token

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/page_id" \
     -H "Content-Type: application/json" \
     -d '{
           "about": "This is an awesome cafe located downtown!",
           "access_token": "page_access_token"
         }'
```

**Success Response:**
```json
{
  "success": true
}
```

**Updatable Fields:**
- `about` - Page description
- `description` - Detailed description
- `website` - Website URL
- `emails` - Contact emails
- And more (see Page Reference)

**Use Cases:**
- Update Page information programmatically
- Sync Page details from your system
- Bulk update multiple Pages

---

### 4. Page Upcoming Changes API

**Purpose:** View and accept or reject changes suggested by Facebook to fix possible errors on your Facebook Page.

**Requirements:**
- `pages_manage_metadata` permission
- Page access token from a person who can perform the **MODERATE** task on the Page

**Response Options:**
1. **Do nothing** - Changes take effect at designated time (if timer is active)
2. **Accept** - Changes take effect immediately
3. **Reject** - No changes are made

---

#### Get Proposed Changes

**Endpoint:** `GET /{page-id}/upcoming_changes`

**Purpose:** Get a list of all proposed changes for a Page.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/{page-id}/upcoming_changes?access_token={page-access-token}"
```

**Alternative Endpoint:** `GET /{page-id}` (may also return upcoming changes)

**Response Structure:**
```json
{
  "data": [
    {
      "id": "{proposed-change-1-id}",
      "page": {
        "name": "My Page",
        "id": "{page-id}"
      },
      "effective_time": "2017-10-16T10:19:49+0000",
      "timer_status": "stopped",
      "change_type": "knowledge_proposal",
      "proposal": {
        "id": "1570719759662530",
        "category": "category",
        "current_value": "273819889375819, 161516070564222, 152142351517013",
        "proposed_value": "273819889375819, 161516070564222, 152142351517013, 273819889375819"
      }
    },
    {
      "id": "{proposed-change-2-id}",
      "page": {
        "name": "My Page",
        "id": "{page-id}"
      },
      "effective_time": "2017-11-21T07:03:54+0000",
      "timer_status": "already_fired",
      "change_type": "knowledge_proposal",
      "proposal": {
        "id": "1603101113091061",
        "category": "category",
        "current_value": "273819889375819, 161516070564222, 152142351517013",
        "proposed_value": "273819889375819, 161516070564222, 152142351517013, 273819889375819",
        "acceptance_status": "accepted"
      }
    }
  ]
}
```

**Response Fields:**
- `id` - ID of the upcoming change
- `page.name` - Name of the Page
- `page.id` - ID of the Page
- `effective_time` - When the change will take effect (ISO 8601 format)
- `timer_status` - Status of the timer:
  - `"active"` - Timer is running, change will happen at effective_time
  - `"stopped"` - Timer stopped (change was accepted or rejected manually)
  - `"already_fired"` - Timer expired, change was automatically applied
- `change_type` - Type of change (usually "knowledge_proposal")
- `proposal.id` - ID of the proposal (use this to accept/reject)
- `proposal.category` - Category of the change (see categories below)
- `proposal.current_value` - Current value on the Page
- `proposal.proposed_value` - Value Meta proposes to change to
- `proposal.acceptance_status` - Status: "pending", "accepted", or "rejected"

**Use Cases:**
- Review all proposed changes for a Page
- Display pending changes to users
- Make decisions on whether to accept/reject changes

---

#### Accept or Reject a Proposed Change

**Endpoint:** `POST /{proposal-id}`

**Purpose:** Actively accept or reject Meta's proposed changes to your Page.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/{proposal-id}?accept=true&access_token={page-access-token}"
```

**Alternative Format:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/{proposal-id}" \
     -H "Content-Type: application/json" \
     -d '{
           "accept": "true",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `accept` - Set to `"true"` to accept, `"false"` to reject
- `proposal-id` - The `proposal.id` from the GET response or webhook notification
- `access_token` - Page access token

**Success Response:**
```json
{
  "succeed": true
}
```

**Note:** The proposal ID can be obtained from:
- `proposal.id` field in GET `/upcoming_changes` response
- `proposal.id` from `page_upcoming_change` webhook
- `value.id` from `page_change_proposal` webhook

**Use Cases:**
- Automatically accept/reject Meta's suggestions
- Review and approve Page changes
- Maintain control over Page information
- Implement approval workflow for Page changes

---

#### Page Change Webhooks

**Webhook Subscriptions:**
- `page_upcoming_change` - Notifications about upcoming changes
- `page_change_proposal` - Notifications about new proposed changes

**Webhook: page_upcoming_change**

**Notification Structure:**
```json
{
  "field": "page_upcoming_change",
  "action": "pending",
  "value": {
    "id": "123456",
    "page": {
      "id": "7878832",
      "name": "Page Name"
    },
    "effective_time": "2017-03-01 12:00:00",
    "change_type": "knowledge_proposal",
    "timer_status": "active",
    "proposal": {
      "id": "id of the page change proposal",
      "category": "menu link",
      "acceptance_status": "pending",
      "current_value": "https://www.oldmenu.com/",
      "proposed_value": "https://www.newmenu.com/"
    }
  }
}
```

**Action Values:**
- `"pending"` - Change is pending
- `"accepted_manually"` - Change was manually accepted
- `"accepted_automatically"` - Change was automatically accepted (timer expired)
- `"rejected_manually"` - Change was manually rejected

**Webhook: page_change_proposal**

**Notification Structure:**
```json
{
  "field": "page_change_proposal",
  "action": "created",
  "value": {
    "id": "{change-proposal-id}",
    "category": "menu link",
    "current_value": "https://www.menuold.com/",
    "proposed_value": "https://www.menunew.com/",
    "acceptance_status": "pending"
  }
}
```

**Action Values:**
- `"created"` - New proposal created

**Use Cases:**
- Real-time notifications of proposed changes
- Automatic handling of Page change proposals
- Alert users when Meta suggests changes
- Implement approval workflows

---

#### Page Change Proposal Categories

Page Change Proposals can affect various aspects of a Page. Here are the categories:

| Category Name | Parameter | Example Values |
|--------------|-----------|----------------|
| **Hotel Booking Service Link** | `place_scraped_hotel_booking_website` | Current: `-`, Proposed: Link to hotel booking service |
| **Business Address** | `place_address` | Array: `{"street": "...", "zip": "...", "city": "..."}` |
| **Business Type** | `page_business_type` | E-commerce, Service Area, Public Storefront, Workplace, etc. |
| **Category** | `place_topic` | Financial Service, Restaurant, etc. |
| **Coordinates** | `place_coordinates` | Coordinates of the physical store |
| **Cover Photo** | `timeline_cover_photo` | Link of the cover photo |
| **Email** | `page_email` | Ex. `mypagebiz@email.com` |
| **Meal Type Served** | `place_restaurant_good_for` | Breakfast, Lunch, Dinner, Coffee |
| **Menu Link** | `place_scraped_menu` | Current: `-`, Proposed: Link to restaurant's menu |
| **Open Hours** | `place_hours` | Always Open, Permanently Closed, Hours Not Available, or specific hours |
| **Phone** | `page_phone` | Ex. `650-555-1000` |
| **Place Price Range** | `place_price_range` | `$`, `$$`, `$$$`, `$$$$` |
| **General Services Website** | `place_scraped_service_website` | Current: `-`, Proposed: Website URL |
| **Website** | `page_website` | Ex. `https://MyWebsite.com` |

**Notes:**
- Only changed fields are shown in the response
- Current value may be `-` for new additions
- Address changes show only modified fields in the array format

**Use Cases:**
- Understand what type of change is being proposed
- Display user-friendly category names in UI
- Filter changes by category
- Handle different categories with appropriate logic

---

### 5. Page Settings

#### Get Page Settings

**Endpoint:** `GET /page_id/settings`

**Purpose:** Get all settings for a Page.

**Requirements:**
- Must have **MANAGE** task
- Use Page access token

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/v24.0/page_id/settings?access_token=page_access_token"
```

**Response Structure:**
```json
{
  "data": [
    {
      "setting": "USERS_CAN_POST",
      "value": false
    },
    {
      "setting": "USERS_CAN_MESSAGE",
      "value": true
    },
    {
      "setting": "USERS_CAN_POST_PHOTOS",
      "value": true
    }
  ]
}
```

**Common Settings:**
- `USERS_CAN_POST` - Users can post on Page
- `USERS_CAN_MESSAGE` - Users can message Page
- `USERS_CAN_POST_PHOTOS` - Users can post photos
- And many more (see Page Settings Reference)

**Use Cases:**
- Display Page settings in UI
- Sync settings with your system
- Audit Page configuration

#### Update Page Settings

**Endpoint:** `POST /page_id/settings`

**Purpose:** Update settings for a Page.

**Requirements:**
- Must have **MANAGE** task
- Use Page access token

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/page_id/settings" \
     -H "Content-Type: application/json" \
     -d '{
           "option": {"USERS_CAN_MESSAGE": "true"},
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `option` - Object with setting name and value (string "true" or "false")

**Success Response:**
```json
{
  "success": true
}
```

**Use Cases:**
- Programmatically manage Page settings
- Bulk update settings across Pages
- Configure Page behavior

---

### 6. Get Reviews

**Endpoint:** `GET /page_id/ratings`

**Purpose:** Get reviews/ratings for a Page.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/page_id/ratings?access_token=page_access_token"
```

**Response Structure:**
```json
{
  "data": [
    {
      "created_time": "unixtimestamp",
      "recommendation_type": "positive",
      "review_text": "I love this page!",
      "reviewer": {
        "name": "Person One",
        "id": "psid_for_one"
      }
    },
    {
      "created_time": "unixtimestamp",
      "recommendation_type": "positive",
      "review_text": "This page is wonderful!",
      "reviewer": {
        "name": "Person Two",
        "id": "psid_for_two"
      }
    }
  ]
}
```

**Response Fields:**
- `created_time` - Unix timestamp when review was created
- `recommendation_type` - "positive" or "negative"
- `review_text` - Text content of the review
- `reviewer.name` - Name of the reviewer
- `reviewer.id` - Page-scoped User ID (PSID) of reviewer

**Use Cases:**
- Display reviews in analytics dashboard
- Track Page reputation
- Respond to reviews
- Analyze customer feedback

---

### 7. Block a Person

**Endpoint:** `POST /page_id/blocked`

**Purpose:** Block a person from commenting on a Page.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/page_id/blocked" \
     -H "Content-Type: application/json" \
     -d '{
           "user": "psid_to_block",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `user` - Page-scoped User ID (PSID) of the person to block

**Success Response:**
```json
{
  "psid_to_block": true
}
```

**Response:**
- Returns object with PSID as key and `true` as value if successful

**Use Cases:**
- Moderate Page comments
- Block spam users
- Manage Page community
- Implement moderation features

**Note:** To unblock, you would need to use DELETE method (check Page Blocked Reference)

---

### 8. Comments and @Mentions

**Purpose:** Comment on Page posts or comments, and @mention or tag specific people or Pages in comments.

**Requirements:**
- **Permissions:**
  - `pages_manage_engagement` - Manage engagement on Page
  - `pages_read_engagement` - Read engagement data
  - `pages_read_user_engagement` - Read user engagement data
- **Tasks:**
  - **MODERATE** task - Required for commenting
  - **CREATE_CONTENT** task - Required for creating comments
- **Features:**
  - **Page Mentioning** feature - Required for @mentions
- **Page Settings:**
  - Page must have "Others Tagging this Page" enabled in Settings

**Important IDs:**
- **Page Post ID** - ID of the Page post to comment on
- **Comment ID** - ID of the comment to reply to
- **Page-scoped User ID (PSID)** - ID of person to @mention

---

#### Comment on a Post

**Endpoint:** `POST /{page_post_id}/comments`

**Purpose:** Comment on a Page post. The author of the comment will be the Page.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/page_post_id/comments" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_message_text",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `message` - The content of your comment (required)
- `access_token` - Page access token (required)

**Success Response:**
```json
{
  "id": "comment_id"
}
```

**Response Fields:**
- `id` - The comment ID (store for tracking)

**Limitations:**
- If Page is unpublished, no one can comment on Page posts
- Cannot comment as a User (will get error 1705: "There was an error posting to this wall")
- Must comment as the Page

**Use Cases:**
- Respond to user comments on Page posts
- Engage with Page audience
- Provide customer support
- Moderate discussions

---

#### Get Comments

**Endpoint:** `GET /{page_post_id}/comments`

**Purpose:** Get all comments on a Page post, including commenter information for @mentions.

**Request Example:**
```bash
curl -i -X GET "https://graph.facebook.com/page_post_id/comments?fields=from,message&access_token=page_access_token"
```

**Parameters:**
- `fields` - Comma-separated list of fields to retrieve:
  - `from` - Get commenter's name and PSID (required for @mentions)
  - `message` - Get comment content
  - `created_time` - Get when comment was created
  - `id` - Get comment ID

**Success Response:**
```json
{
  "data": [
    {
      "created_time": "2020-02-19T23:05:53+0000",
      "from": {
        "name": "commentor_name",
        "id": "commentor_PSID"
      },
      "message": "comment_content",
      "id": "comment_id"
    }
  ],
  "paging": {
    "cursors": {
      "before": "MQZDZD",
      "after": "MQZDZD"
    }
  }
}
```

**Response Fields:**
- `id` - Comment ID
- `message` - Comment text content
- `created_time` - When comment was created (ISO 8601 format)
- `from.name` - Name of commenter
- `from.id` - Page-scoped User ID (PSID) of commenter
- `paging` - Pagination cursors for retrieving more comments

**Use Cases:**
- Retrieve all comments on a post
- Get commenter PSIDs for @mentions
- Display comments in UI
- Monitor engagement on posts
- Implement comment moderation

---

#### Comment on a Comment (Reply)

**Endpoint:** `POST /{comment_id}/comments`

**Purpose:** Reply to a comment on a Page post. The author of the reply will be the Page.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/comment_id/comments" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_reply_text",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `message` - The content of your reply (required)
- `access_token` - Page access token (required)

**Success Response:**
```json
{
  "id": "reply_comment_id"
}
```

**Response Fields:**
- `id` - The reply comment ID

**Use Cases:**
- Reply to specific comments
- Provide detailed responses
- Continue conversations
- Address individual concerns

---

#### @Mention or Tag in Comments

**Purpose:** Mention or tag a specific person or Page in a comment. A notification will be sent to the mentioned person.

**Common Use Cases:**
- Reply to a specific person who commented on a Page post
- Reply to a specific person who commented on a comment (when there are multiple comments)
- Batch reply to multiple people who commented

**Limitations:**
- Page Settings must allow "Others Tagging this Page"
- Page can only mention a person if:
  - The person commented on a Page post, OR
  - The person created the Page post
- For testing: Must be admin/developer of the app and admin of the Pages used

**Mention Format:**
- Single mention: `@[PSID]` or `@[Page_ID]`
- Multiple mentions: `@[PSID1,PSID2,PSID3]` (comma-separated array)

---

#### Reply to a Post with @Mention

**Endpoint:** `POST /{page_post_id}/comments`

**Purpose:** Comment on a Page post and @mention the person who created the post.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/page_post_id/comments" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_message_text @[PSID]",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `message` - Comment text with @mention format: `@[PSID]` or `@[Page_ID]`
- `access_token` - Page access token

**Mention Format:**
- Use `@[PSID]` where PSID is the Page-scoped User ID of the person who created the post
- Use `@[Page_ID]` to mention another Page

**Success Response:**
```json
{
  "id": "comment_id"
}
```

**Use Cases:**
- Directly respond to post creator
- Notify post creator of your response
- Tag relevant people in responses

---

#### Reply to a Comment with @Mention

**Endpoint:** `POST /{comment_id}/comments`

**Purpose:** Reply to a comment and @mention the person who made that comment.

**Request Example:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/comment_id/comments" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_reply_text @[PSID]",
           "access_token": "page_access_token"
         }'
```

**Parameters:**
- `message` - Reply text with @mention format
- `access_token` - Page access token

**Mention Multiple People:**
```bash
curl -i -X POST "https://graph.facebook.com/v24.0/comment_id/comments" \
     -H "Content-Type: application/json" \
     -d '{
           "message": "your_reply_text @[PSID1,PSID2,PSID3]",
           "access_token": "page_access_token"
         }'
```

**Mention Format:**
- Single: `@[PSID]`
- Multiple: `@[PSID1,PSID2,PSID3]` (comma-separated array)

**Success Response:**
```json
{
  "id": "reply_comment_id"
}
```

**Use Cases:**
- Reply to specific commenters
- Batch reply to multiple people
- Notify multiple people in one comment
- Tag relevant people in discussions

---

#### Best Practices for Comments and @Mentions

1. **Get PSIDs First**
   - Always retrieve comments with `fields=from,message` to get PSIDs
   - Store PSIDs for future @mentions
   - PSIDs are unique per User-Page pair

2. **Handle Pagination**
   - Comments endpoint supports pagination
   - Use `paging.cursors` to retrieve all comments
   - Implement pagination in your UI

3. **Error Handling**
   - Handle error 1705 (cannot comment as User)
   - Check if Page is published before commenting
   - Verify Page settings allow tagging
   - Handle cases where person cannot be mentioned

4. **Rate Limiting**
   - Be mindful of rate limits when commenting
   - Don't spam comments
   - Implement delays between comments if needed

5. **Content Moderation**
   - Review comments before @mentioning
   - Use @mentions strategically
   - Don't overuse @mentions (can be annoying)

---

## API Endpoints Reference

### Key Endpoints to Use:

1. **Get User's Pages**
   ```
   GET /me/accounts
   GET /user_id/accounts
   ```
   - Returns list of Pages user has access to
   - Includes Page ID and Page Access Token
   - Returns tasks available for each Page

2. **Create Page Post**
   ```
   POST /{page-id}/feed
   ```
   - Create a post on the Page
   - Parameters: 
     - `message` (required) - Post text content
     - `access_token` (required) - Page Access Token
     - `link` (optional) - URL for link posts
     - `published` (optional) - Boolean, default true
     - `scheduled_publish_time` (optional) - Unix timestamp for scheduling (10 minutes to 30 days)
     - `targeting` (optional) - Geographic targeting object
   - Supports immediate and scheduled posts
   - Returns post ID

3. **Get Page Posts**
   ```
   GET /{page-id}/feed
   GET /{page-id}/posts
   ```
   - Retrieve posts from a Page
   - Returns array of post objects with id, message, created_time
   - Supports pagination
   - Note: Live video posts have limitations if expired

4. **Update Page Post**
   ```
   POST /{page_post_id}
   ```
   - Update a Page post
   - Parameters: message, link, etc.
   - Limitation: Can only update posts created by your app
   - Returns success boolean

5. **Delete Page Post**
   ```
   DELETE /{page_post_id}
   ```
   - Delete a Page post
   - Returns success boolean

6. **Publish Photo to Page**
   ```
   POST /{page-id}/photos
   ```
   - Publish a photo to Page
   - Parameters: url (required), message (optional)
   - Returns photo_id and post_id

4. **Get Page Insights (Single Metric)**
   ```
   GET /{page-id}/insights/{metric-name}
   ```
   - Get a specific metric for a Page
   - Returns metric data for all periods (day, week, days_28)
   - Requires read_insights permission and ANALYZE task

5. **Get Page Insights (Multiple Metrics)**
   ```
   GET /{page-id}/insights?metric=metric1,metric2
   ```
   - Get multiple metrics in a single request
   - Parameters: metric (comma-separated), period, since, until
   - Supports date range filtering

6. **Get Post Insights**
   ```
   GET /{page-post-id}/insights?metric=metric1,metric2
   ```
   - Get metrics for a specific Page post
   - Common metrics: post_reactions_*, post_impressions, post_engaged_users
   - Period is usually lifetime for posts

7. **Get Video Ad Breaks Insights (Page-Level)**
   ```
   GET /{page-id}/insights?metric=page_daily_video_ad_break_ad_impressions_by_crosspost_status
   ```
   - Get daily video ad break impressions for Page
   - Requires monetization insights access
   - Returns crossposted and owned impressions

8. **Get Video Ad Breaks Insights (Post-Level)**
   ```
   GET /{page-post-id}/insights?metric=post_video_ad_break_ad_impressions
   ```
   - Get video ad break impressions for specific post
   - Supports daily (with since/until) and lifetime periods

9. **Search for Pages**
   ```
   GET /pages/search?q=keyword&fields=id,name,location,link
   ```
   - Search for Facebook Pages by keyword
   - Parameters: q (search query), fields (optional)
   - Returns list of matching Pages with location, verification status, etc.
   - Use for finding Pages to @mention or tag

5. **Get Page Roles/Tasks**
   ```
   GET /{page-id}/roles
   ```
   - Get list of people who can perform tasks on Page
   - Requires MANAGE task
   - Returns name, PSID, and tasks for each person

6. **Get Page Details**
   ```
   GET /{page-id}?fields=field1,field2,...
   ```
   - Get detailed information about Page
   - Requires MANAGE task or Page Public Content Access feature
   - Fields: about, location, hours, emails, website, etc.

7. **Update Page Details**
   ```
   POST /{page-id}
   ```
   - Update Page information
   - Requires MANAGE task
   - Parameters: about, description, website, emails, etc.

8. **Get Page Settings**
   ```
   GET /{page-id}/settings
   ```
   - Get all settings for a Page
   - Requires MANAGE task
   - Returns array of setting objects

9. **Update Page Settings**
   ```
   POST /{page-id}/settings
   ```
   - Update Page settings
   - Requires MANAGE task
   - Parameters: option object with setting name and value

10. **Get Page Reviews**
    ```
    GET /{page-id}/ratings
    ```
    - Get reviews/ratings for Page
    - Returns reviews with recommendation_type, review_text, reviewer info

11. **Block a Person**
    ```
    POST /{page-id}/blocked
    ```
    - Block person from commenting on Page
    - Parameter: user (PSID of person to block)

12. **Get Upcoming Changes**
    ```
    GET /{page-id}/upcoming_changes
    ```
    - Get list of all proposed changes for a Page
    - Requires pages_manage_metadata permission and MODERATE task
    - Returns array of proposed changes with timer status

13. **Accept/Reject Meta Changes**
    ```
    POST /{proposal-id}
    ```
    - Accept or reject Meta's proposed Page changes
    - Parameter: accept (true/false)
    - Use proposal.id from GET response or webhook

14. **Comment on a Post**
    ```
    POST /{page_post_id}/comments
    ```
    - Comment on a Page post as the Page
    - Parameter: message (required)
    - Requires MODERATE and CREATE_CONTENT tasks

15. **Get Comments**
    ```
    GET /{page_post_id}/comments
    ```
    - Get all comments on a Page post
    - Parameters: fields (from, message, created_time, id)
    - Returns commenter PSIDs for @mentions
    - Supports pagination

16. **Reply to a Comment**
    ```
    POST /{comment_id}/comments
    ```
    - Reply to a comment on a Page post
    - Parameter: message (required)
    - Can include @mentions in message

17. **Comment with @Mention**
    ```
    POST /{page_post_id}/comments
    POST /{comment_id}/comments
    ```
    - Comment or reply with @mention
    - Format: message with @[PSID] or @[PSID1,PSID2,PSID3]
    - Requires Page Mentioning feature

---

## Security Considerations

1. **Token Storage**
   - Store Page Access Tokens encrypted in database
   - Never expose tokens in frontend
   - Use secure environment variables for App ID and Secret

2. **Token Refresh**
   - Implement automatic token refresh before expiration
   - Handle token revocation gracefully
   - Notify users if re-authentication is needed

3. **Permissions**
   - Request only necessary permissions
   - Explain why each permission is needed
   - Handle permission denial gracefully

---

## Next Steps

1. Set up Facebook App in Meta Developer Portal
2. Configure OAuth redirect URLs
3. Implement Facebook Login for Business
4. Test token exchange flow
5. Implement Page post creation
6. Add scheduling support
7. Set up error handling and logging
8. Submit for App Review (for production)

---

## Additional Resources

- [Graph API Documentation](https://developers.facebook.com/docs/graph-api)
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow)
- [App Review Process](https://developers.facebook.com/docs/app-review)
- [Rate Limits Documentation](https://developers.facebook.com/docs/graph-api/overview/rate-limiting)
- [Webhooks Documentation](https://developers.facebook.com/docs/graph-api/webhooks)

---

## Response Structures

### Get Pages Response (`/me/accounts`)

```json
{
  "data": [
    {
      "access_token": "EAAxxxxxxxxxxxx",
      "category": "Internet Company",
      "category_list": [
        {
          "id": "2256",
          "name": "Internet Company"
        }
      ],
      "name": "My Page Name",
      "id": "123456789012345",
      "tasks": [
        "ANALYZE",
        "ADVERTISE",
        "MODERATE",
        "CREATE_CONTENT"
      ]
    }
  ]
}
```

**Fields:**
- `access_token` - Short-lived Page Access Token (needs exchange)
- `id` - Page ID (use for API calls)
- `name` - Page name (for UI)
- `category` - Page category
- `tasks` - Array of tasks (must include CREATE_CONTENT for posting)

### Create Post Response (`/{page-id}/feed`)

```json
{
  "id": "123456789012345_987654321098765"
}
```

**Fields:**
- `id` - Post ID (format: `{page_id}_{post_id}`)
- Store this ID for tracking and verification

### Get Posts Response (`/{page-id}/feed`)

```json
{
  "data": [
    {
      "created_time": "2020-03-25T17:33:34+0000",
      "message": "Hello World!",
      "id": "422575694827569_917077345377399"
    }
  ]
}
```

**Fields:**
- `id` - Post ID
- `message` - Post content
- `created_time` - ISO 8601 timestamp

---

## Important Implementation Notes

### Token Lifecycle

1. **Short-lived Page Token** (from `/me/accounts`)
   - Expires quickly (usually 1-2 hours)
   - Must be exchanged for long-lived token

2. **Long-lived Page Token**
   - Can last up to 60 days
   - Should be refreshed before expiration
   - Store securely in database

3. **Token Exchange Process**
   - Use Graph API endpoint to exchange short-lived for long-lived
   - Implement automatic refresh mechanism
   - Handle token revocation

### Scheduling Posts

- **Minimum delay:** 10 minutes in the future
- **Maximum delay:** 30 days in the future (corrected from 6 months)
- **Time formats supported:**
  - Unix timestamp (in seconds) - e.g., `1530432000`
  - ISO 8601 timestamp string - e.g., `2018-09-01T10:15:30+01:00`
  - PHP strtotime() compatible strings - e.g., `+2 weeks`, `tomorrow`
- Use `scheduled_publish_time` parameter with `published: false`
- **Important:** Read back `scheduled_publish_time` after creation if using relative date strings to verify it's correct
- Verify scheduled posts appear in Page's scheduled posts

### Audience Targeting

- Use `targeting.geo_locations` parameter to limit post visibility
- Can target by countries (array of country codes like `["CA", "US"]`)
- Can target by cities (array of city objects with `key` and `name`)
- **Limitation:** Don't use both country and region within that country (causes overlap error: "Some of your locations overlap")
- Choose either country OR region, not both
- Alternative parameter: `feed_targeting.geo_locations`

### Post Types

1. **Text Post** - Just `message` parameter
2. **Link Post** - `message` + `link` parameters
3. **Photo Post** - Use `POST /{page-id}/photos` endpoint with `url` parameter
4. **Video Post** - Use Video API (requires `publish_video` permission)

### Post Updates and Deletes

- **Update limitation:** Can only update posts created by your app
- Cannot update posts created by other apps or manually on Facebook
- Store which app created each post to know if it can be updated
- Deletes are permanent - implement confirmation before deleting
- Post permalink format: `https://www.facebook.com/{page_post_id}`

### Error Handling

Common errors to handle:
- `190` - Invalid access token
- `200` - Permission denied
- `4` - Rate limit exceeded
- `100` - Invalid parameter
- `368` - Temporarily blocked for posting too frequently

### Page Management Considerations

1. **Task Permissions**
   - Different operations require different tasks
   - CREATE_CONTENT - For posting
   - MANAGE - For settings, details, roles
   - MODERATE - For blocking users, managing comments
   - Check available tasks before attempting operations

2. **Page-Scoped User IDs (PSID)**
   - Users are identified by PSID in Page context
   - PSID is unique per User-Page pair
   - Use PSID for blocking users, viewing roles, reviews

3. **Page Details Caching**
   - Page details don't change frequently
   - Consider caching Page information
   - Refresh periodically or on-demand

4. **Settings Management**
   - Settings are boolean values (true/false)
   - Use string "true" or "false" in API calls
   - Be careful when updating settings - test first

5. **Webhooks for Page Changes**
   - Subscribe to `page_upcoming_change` webhook
   - Subscribe to `page_change_proposal` webhook
   - Handle Meta's proposed changes automatically
   - Accept/reject changes programmatically
   - Monitor timer status to know when changes will auto-apply
   - Handle different webhook actions: pending, accepted_manually, accepted_automatically, rejected_manually

6. **Upcoming Changes Management**
   - Regularly poll `GET /{page-id}/upcoming_changes` or use webhooks
   - Store proposed changes in database for review
   - Display pending changes to users in UI
   - Implement approval workflow for changes
   - Handle different change categories appropriately
   - Monitor `timer_status` to know if action is needed
   - Auto-accept or auto-reject based on business rules
   - Track which changes were accepted/rejected and when

7. **Comment Management**
   - Implement comment retrieval with PSID extraction
   - Store comments in database for tracking
   - Implement @mention functionality
   - Handle comment pagination
   - Verify Page settings allow tagging before @mentioning
   - Check if Page is published before commenting
   - Handle error 1705 (cannot comment as User)
   - Implement rate limiting for comments
   - Support batch @mentions for multiple users
   - Track which comments have been replied to

---

## Notes

- This document will be updated as more Meta documentation is reviewed
- Additional endpoints and features will be added as needed
- Keep this document synchronized with Meta's latest API changes
- Current API version: v24.0 (check for updates)
- Test thoroughly in Development Mode before App Review

---

## Next Steps for Implementation

1. **Setup Phase**
   - Create Facebook App in Meta Developer Portal
   - Configure OAuth redirect URLs
   - Add required permissions to app

2. **Development Phase**
   - Implement Facebook Login for Business
   - Test token exchange flow
   - Implement Page listing (`/me/accounts`)
   - Implement post creation (`/{page-id}/feed`)
   - Add post verification
   - Implement scheduled posts (10 minutes to 30 days)
   - Add audience targeting (geographic)
   - Implement photo publishing (`/{page-id}/photos`)
   - Add post update functionality (`POST /{page_post_id}`)
   - Add post delete functionality (`DELETE /{page_post_id}`)
   - Handle different post types (text, link, photo, video)
   - Implement Page details retrieval (`/{page-id}`)
   - Implement Page settings management (`/{page-id}/settings`)
   - Add Page reviews retrieval (`/{page-id}/ratings`)
   - Implement user blocking (`/{page-id}/blocked`)
   - Add Page roles/tasks retrieval (`/{page-id}/roles`)
   - Implement upcoming changes retrieval (`/{page-id}/upcoming_changes`)
   - Add accept/reject change functionality (`POST /{proposal-id}`)
   - Set up webhooks for page_upcoming_change and page_change_proposal
   - Implement change approval workflow
   - Implement comment on posts (`POST /{page_post_id}/comments`)
   - Implement get comments (`GET /{page_post_id}/comments`)
   - Implement reply to comments (`POST /{comment_id}/comments`)
   - Add @mention functionality with PSID extraction
   - Implement comment pagination
   - Add Page Mentioning feature to app
   - Implement Page insights retrieval (`GET /{page-id}/insights`)
   - Implement post insights retrieval (`GET /{page-post-id}/insights`)
   - Add insights caching (2 years for public Pages, 5 days for unpublished)
   - Implement video ad breaks insights (if monetization enabled)
   - Audit and replace deprecated metrics before November 15, 2025
   - Update code to use alternative metrics (page_follows, page_media_view, post_media_view)
   - Implement Page search functionality (`GET /pages/search`)
   - Add Page search UI for finding Pages to @mention
   - Integrate search with @mention functionality

3. **Testing Phase**
   - Test with Graph Explorer
   - Test scheduled posts
   - Test error handling
   - Test token refresh

4. **Production Phase**
   - Submit for App Review
   - Get Advanced Access for Business apps
   - Deploy to production
   - Monitor API usage and errors

---

## Changelog

This section tracks important changes, deprecations, and updates to the Pages API over time.

**Note:** Facebook Pages and related endpoints and fields will be made available for the new Pages experience in the future.

---

### November 15, 2025 - Page Insights API Updates

**Applies to:** All API versions

**Status:** ⚠️ **UPCOMING DEPRECATION**

On November 15, 2025, the following Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics.

**Deprecated Metrics:**

| Deprecated Metric | Alternative |
|-------------------|-------------|
| `page_fans` | `page_follows` |
| `page_fans_locale` | - |
| `page_fans_city` | `page_follows_city` |
| `page_fans_country` | `page_follows_country` |
| `page_fan_adds` | - |
| `page_fan_adds_unique` | - |
| `page_fan_removes` | - |
| `page_fan_removes_unique*` | - |
| `page_impressions*` | `page_media_view` |
| `page_impressions_paid*` | `page_media_view` with `is_from_ads` breakdown |
| `page_impressions_viral*` | - |
| `page_impressions_nonviral*` | - |
| `post_impressions*` | `post_media_view` |
| `post_impressions_paid*` | `post_media_view` with `is_from_ads` breakdown |
| `post_impressions_fan*` | `post_media_view` with `is_from_followers` breakdown |
| `post_impressions_organic*` | `post_media_view` with `is_from_ads` breakdown |
| `post_impressions_viral*` | - |
| `post_impressions_nonviral*` | - |

**Action Required:**
- Update all code using these metrics before November 15, 2025
- Replace deprecated metrics with alternatives listed above
- Test thoroughly after migration

---

### September 16, 2024 - Page Insights API Updates

**Applies to:** All API versions

**Status:** ✅ **DEPRECATED** (Currently returns invalid metric error)

The following Page Insights metrics have been deprecated for all API versions. The API returns an invalid metric error when calling any of these metrics.

**Deprecated Metrics:**

**Page-Level Metrics:**
- `page_call_phone_clicks_logged_in_by_locale_unique`
- `page_call_phone_clicks_logged_in_count`
- `page_call_phone_clicks_logged_in_unique`
- `page_consumptions_by_consumption_type`
- `page_consumptions_by_consumption_type_unique`
- `page_consumptions_unique`
- `page_cta_clicks_logged_in_total`
- `page_cta_clicks_logged_in_unique`
- `page_daily_follows_by_paid_non_paid_unique`
- `page_daily_follows_by_source`
- `page_daily_follows_by_source_unique`
- `page_daily_unfollows_by_source`
- `page_daily_unfollows_by_source_unique`
- `page_fans_by_like_source`
- `page_fans_by_like_source_unique`
- `page_fans_by_unlike_source`
- `page_fans_by_unlike_source_unique`
- `page_fans_online`
- `page_fans_online_per_day`
- `page_get_directions_clicks_logged_in_count`
- `page_get_directions_clicks_logged_in_unique`
- `page_impressions_by_age_gender_unique`
- `page_impressions_by_city_unique`
- `page_impressions_by_country_id_unique`
- `page_impressions_by_country_unique`
- `page_impressions_by_locale_unique`
- `page_impressions_by_paid_non_paid`
- `page_impressions_by_paid_non_paid_unique`
- `page_impressions_by_story_type`
- `page_impressions_by_story_type_unique`
- `page_impressions_organic_unique_v2`
- `page_impressions_organic_v2`
- `page_impressions_frequency_distribution`
- `page_impressions_viral_frequency_distribution`
- `page_negative_feedback`
- `page_negative_feedback_by_type`
- `page_negative_feedback_by_type_unique`
- `page_negative_feedback_unique`
- `page_places_checkin_total`
- `page_places_checkin_total_unique`
- `page_palces_checkins_by_age_gender` (Note: typo in original metric name)
- `page_places_checkins_by_city`
- `page_places_checkins_by_country`
- `page_places_checkins_by_locale`
- `page_posts_impressions_by_paid_non_paid`
- `page_posts_impressions_by_paid_non_paid_unique`
- `page_posts_impressions_frequency_distribution`
- `page_posts_impressions_organic`
- `page_posts_impressions_organic_unique`
- `page_posts_impressions_organic_v2` (on hold)
- `page_story_adds_by_country_unique`
- `page_tab_views_login_top`
- `page_tab_views_login_top_unique`
- `page_tab_views_logout_top`
- `page_views`
- `page_views_external_referrals`
- `page_views_login_unique`
- `page_views_login`
- `page_views_logout`
- `page_views_unique`
- `page_website_clicks_logged_in_by_city_unique`
- `page_website_clicks_logged_in_by_country_unique`
- `page_website_clicks_logged_in_by_locale_unique`
- `page_website_clicks_logged_in_count`
- `page_website_clicks_logged_in_unique`

**Post-Level Metrics:**
- `post_clicks_unique*`
- `post_clicks_by_type_unique`
- `post_cta_clicks_by_type`
- `post_cta_clicks_total`
- `post_engaged_fan`
- `post_engaged_users*`
- `post_impressions_by_paid_non_paid`
- `post_impressions_by_story_type*`
- `post_impressions_by_story_type_unique*`
- `post_negative_feedback*`
- `post_negative_feedback_by_type*`
- `post_negative_feedback_by_type_unique*`
- `post_negative_feedback_unique*`

---

### June 17, 2024 - Page Insights API Updates (Announcement)

**Applies to:** All API versions

**Status:** ✅ **DEPRECATED** (Effective September 16, 2024)

This was an announcement that the metrics listed above would be deprecated on September 16, 2024. See September 16, 2024 section for the complete list.

---

### March 14, 2024 - Page Insights Metrics Deprecation

**Applies to:** All API versions

**Status:** ✅ **DEPRECATED** (Currently returns invalid metric error)

On March 14, 2024, a number of Page Insights metrics were deprecated for all API versions. The API returns an invalid metric error when calling any of these metrics.

**Deprecated Metrics:**

**Page-Level Metrics:**
- `page_call_phone_clicks_by_age_gender_logged_in_unique`
- `page_call_phone_clicks_by_site_logged_in_unique`
- `page_call_phone_clicks_logged_in_by_city_unique`
- `page_call_phone_clicks_logged_in_by_country_unique`
- `page_call_phone_clicks_logged_in_by_locale_unique`
- `page_consumptions`
- `page_content_activity`
- `page_content_activity_by_action_type`
- `page_content_activity_by_action_type_unique`
- `page_content_activity_by_age_gender_unique`
- `page_content_activity_by_city_unique`
- `page_content_activity_by_country_unique`
- `page_content_activity_by_locale_unique`
- `page_content_activity_unique`
- `page_cta_clicks_by_age_gender_logged_in_unique`
- `page_cta_clicks_by_site_logged_in_unique`
- `page_cta_clicks_logged_in_by_city_unique`
- `page_cta_clicks_logged_in_by_country_unique`
- `page_cta_clicks_logged_in_by_locale_unique`
- `page_daily_follows_by_source_unique`
- `page_daily_unfollows_by_source_unique`
- `page_engaged_users`
- `page_fans_by_like_source_unique`
- `page_fans_by_like_source`
- `page_fans_by_unlike_source_unique`
- `page_fans_by_unlike_source`
- `page_fans_gender_age`
- `page_follows_city`
- `page_follows_country`
- `page_follows_gender_age`
- `page_follows_locale`
- `page_get_directions_clicks_by_age_gender_logged_in_unique`
- `page_get_directions_clicks_by_site_logged_in_unique`
- `page_get_directions_clicks_logged_in_by_city_unique`
- `page_get_directions_clicks_logged_in_by_country_unique`
- `page_impressions_frequency_distribution`
- `page_places_checkin_mobile_unique`
- `page_places_checkin_mobile`
- `page_places_checkins_by_age_gender`
- `page_places_checkins_by_city`
- `page_places_checkins_by_country`
- `page_places_checkins_by_locale`
- `page_positive_feedback_by_type_unique`
- `page_positive_feedback_by_type`
- `page_positive_feedback_unique`
- `page_positive_feedback`
- `page_posts_impressions_frequency_distribution`
- `page_views_by_age_gender_logged_in_unique`
- `page_views_by_city_logged_in_unique`
- `page_views_by_country_logged_in_unique`
- `page_views_by_internal_referer_logged_in_unique`
- `page_views_by_locale_logged_in_unique`
- `page_views_by_profile_tab_logged_in_unique`
- `page_views_by_profile_tab_total`
- `page_views_by_referers_logged_in_unique`
- `page_views_by_site_logged_in_unique`
- `page_views_external_referrals`
- `page_views_logged_in_total`
- `page_views_logged_in_unique`
- `page_views_login_unique`
- `page_views_login`
- `page_views_logout`
- `page_website_clicks_by_age_gender_logged_in_unique`
- `page_website_clicks_by_site_logged_in_unique`
- `page_website_clicks_logged_in_by_city_unique`
- `page_website_clicks_logged_in_by_country_unique`
- `page_website_clicks_logged_in_by_locale_unique`

**Post-Level Metrics:**
- `page_actions_post_reactions_anger_total`
- `page_actions_post_reactions_haha_total`
- `page_actions_post_reactions_like_total`
- `page_actions_post_reactions_love_total`
- `page_actions_post_reactions_sorry_total`
- `page_actions_post_reactions_total`
- `page_actions_post_reactions_wow_total`
- `post_activity`
- `post_activity_by_action_type`
- `post_activity_by_action_type_unique`
- `post_activity_unique`
- `post_impressions_fan_paid_unique*`
- `post_impressions_fan_paid*`

---

### December 14, 2023 - Page Insights Metrics Deprecation (Announcement)

**Applies to:** All API versions (Effective March 14, 2024)

**Status:** ✅ **DEPRECATED** (Effective March 14, 2024)

This was an announcement that the metrics listed in the March 14, 2024 section would be deprecated. See March 14, 2024 section for the complete list.

---

### 2021-06-21 - Page Impressum Field

**Status:** ✅ **AVAILABLE**

The Page `impressum` field is now available for Pages.

---

### 2021-03-18 - New Pages Experience Detection

**Status:** ✅ **AVAILABLE**

To determine if a Page has been migrated to the new Pages experience, use the new Page field:
- `has_transitioned_to_new_page_experience` - Boolean field indicating if Page has transitioned

---

### 2021-03-25 - Messenger Endpoints

**Status:** ✅ **AVAILABLE**

Additional endpoints are now available:
- `POST /{page-id}/messages` - Send messages
- `POST /{page-id}/messenger_profile` - Update messenger profile

---

### 2021-01-04 - New Pages Experience Endpoints

**Status:** ✅ **AVAILABLE**

Additional endpoints are now available for the new Pages experience:

**New Endpoints:**
- `POST /{album-id}` - Create/manage albums
- `POST /{canvas-button-id}` - Canvas button operations
- `POST /{canvas-carousel-id}` - Canvas carousel operations
- `POST /{canvas-text-id}` - Canvas text operations
- `DELETE /{comment-id}/likes` - Unlike a comment
- `GET /{comment-id}/reactions` - Get comment reactions
- `GET /{lead-id}` - Get lead information
- `GET /{link-id}/comments` - Get link comments
- `/{media-fingerprint-id}` - Media fingerprint operations
- `DELETE /{page-id}/blocked` - Unblock a user
- `/{page-id}/copyright_whitelisted_partners` - Copyright whitelist
- `/{page-id}?fields=copyright_whitelisted_ig_partners` - Instagram copyright whitelist
- `GET /{page-id}/crosspost_whitelisted_pages` - Get crosspost whitelist
- `POST /{page-id}/picture` - Update Page picture
- `GET /{page-id}/roles` - Get Page roles
- `/{page-id}/settings` - Page settings operations
- `GET /{pagepost-id}/to` - Get post recipients
- `DELETE /{photo-id}` - Delete photo
- `GET /{photo-id}/likes` - Get photo likes
- `GET /{photo-id}/picture` - Get photo picture
- `DELETE /{post-id}/likes` - Unlike a post
- `POST /{video-id}/thumbnails` - Update video thumbnail

---

### 2020-10-02 - New Pages Experience Migration Begins

**Status:** ⚠️ **ONGOING MIGRATION**

Facebook began migrating select Pages to the new Pages experience on October 2, 2020.

**Important:** Some endpoints and fields have different availability for Pages that have transitioned to the new Pages experience.

---

## Available Endpoints for the New Pages Experience

**Status:** ⚠️ **IMPORTANT - Check Page Status**

The following endpoints have **unavailable fields** for Pages that have transitioned to the new Pages experience:

### Endpoints with Unavailable Fields

| Endpoint | Unavailable GET Fields | Unavailable POST Fields |
|----------|----------------------|------------------------|
| `/{comment-id}` | - | - |
| `/{comment-id}/comments` | - | - |
| `/{live-video-id}` | - | - |
| `/{media-fingerprint-id}` | - | - |
| `/{page-id}/conversations` | - | - |
| `/{page-id}/copyright_whitelisted_partners` | - | - |
| `/{page-id}/feed` | `child_attachments`, `feed_targeting`, `scheduled_publish_time` | `backdated_time_granularity`, `child_attachments`, `feed_targeting`, `multi_share_end_card`, `multi_share_optimized`, `published`, `scheduled_publish_time` |
| `/{page-id}/live_videos` | - | - |
| `/{page-id}/media_fingerprints` | - | - |
| `/{page-id}/posts` | `child_attachments`, `feed_targeting` | - |
| `/{page-id}/promotable_posts` | - | - |
| `/{page-id}/videos` | - | - |
| `GET /{page-name}/feed` | - | - |
| `GET /{page-name}/posts` | - | - |
| `/{pagepost-id}` | `backdated_time`, `child_attachments`, `feed_targeting`, `scheduled_publish_time` | - |
| `/{pagepost-id}/comments` | - | - |
| `/{pagepost-id}/likes` | - | - |
| `/{pagepost-id}/reactions` | - | - |
| `/{post-id}` | - | - |
| `/{post-id}/comments` | - | - |
| `/{post-id}/reactions` | - | - |
| `GET /{user-id}/accounts` | - | - |
| `/{video-id}` | - | - |
| `/{video-id}/video_insights` | - | - |
| `/{video_copyright_rule-id}` | - | - |

**Key Limitations for New Pages Experience:**

1. **Feed Endpoint (`/{page-id}/feed`):**
   - Cannot GET: `child_attachments`, `feed_targeting`, `scheduled_publish_time`
   - Cannot POST: `backdated_time_granularity`, `child_attachments`, `feed_targeting`, `multi_share_end_card`, `multi_share_optimized`, `published`, `scheduled_publish_time`

2. **Posts Endpoint (`/{page-id}/posts`):**
   - Cannot GET: `child_attachments`, `feed_targeting`

3. **Page Post (`/{pagepost-id}`):**
   - Cannot GET: `backdated_time`, `child_attachments`, `feed_targeting`, `scheduled_publish_time`

**Action Required:**
- Check if Page has transitioned using `has_transitioned_to_new_page_experience` field
- Update code to handle unavailable fields gracefully
- Use alternative approaches for unavailable functionality
- Test with both old and new Pages experience

---

**Last Updated**: 2024
**Document Status**: Updated with Get Started Guide, Manage a Page Guide, Page Upcoming Changes API, Comments & @Mentions, Posts Guide, Page Insights Guide, Search for a Page, and Changelog - More docs to be added
**API Version**: v24.0
**Sections Included**:
- Pages API Overview
- Get Started Guide
- Posts Guide (Create, Update, Delete, Schedule, Target, Media)
- Get Page Insights (Metrics, Video Ad Breaks, Deprecated Metrics)
- Search for a Page
- Manage a Page Guide
- Page Upcoming Changes API
- Comments and @Mentions
- Changelog (Deprecations, New Features, New Pages Experience)

**Important Notes:**
- **November 15, 2025:** Multiple metrics will be deprecated - see Changelog section
- **September 16, 2024:** Multiple metrics were deprecated - see Changelog section
- **March 14, 2024:** Multiple metrics were deprecated - see Changelog section
- Always check for deprecated metrics before implementation
- Page search requires appropriate access tokens and features
- **New Pages Experience:** Some endpoints/fields unavailable - check `has_transitioned_to_new_page_experience` field


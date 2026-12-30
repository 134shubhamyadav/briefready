export type ReqStatusLabel = 'confirmed' | 'unclear' | 'conflicting' | 'missing';

export type ReqCategoryLabel =
  | 'Deliverable'
  | 'Feature'
  | 'Constraint'
  | 'Date'
  | 'Responsibility'
  | 'Content'
  | 'Technical'
  | 'Definition of Done';

export type TemplateLabel =
  | 'general'
  | 'web_app'
  | 'ecommerce'
  | 'mobile_app'
  | 'capstone'
  | 'branding';

export interface RequirementTrainingExample {
  text: string;
  status: ReqStatusLabel;
  category: ReqCategoryLabel;
  source?: 'seed' | 'feedback';
  createdAt?: string;
}

export interface TemplateTrainingExample {
  text: string;
  templateId: TemplateLabel;
  source?: 'seed' | 'feedback';
}

export const STATUS_LABELS: ReqStatusLabel[] = ['confirmed', 'unclear', 'conflicting', 'missing'];

export const CATEGORY_LABELS: ReqCategoryLabel[] = [
  'Deliverable',
  'Feature',
  'Constraint',
  'Date',
  'Responsibility',
  'Content',
  'Technical',
  'Definition of Done',
];

export const TEMPLATE_LABELS: TemplateLabel[] = [
  'general',
  'web_app',
  'ecommerce',
  'mobile_app',
  'capstone',
  'branding',
];

export const SEED_REQUIREMENT_EXAMPLES: RequirementTrainingExample[] = [
  // ---- CONFIRMED: Deliverable ----
  { text: 'Build a 5-page marketing website including Home, About, Services, Pricing, and Contact.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Deliver a clickable Figma prototype covering onboarding and checkout screens.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Design a primary logo, monochrome mark, and brand guidelines PDF.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Create a responsive landing page for the upcoming webinar registration.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Provide source files in SVG, PNG, and Adobe Illustrator formats.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Deliver an iOS and Android mobile app ready for TestFlight and Play Console.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Build an online clothing store with product catalog and order confirmation emails.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Prepare a 12-slide investor pitch deck exported to PDF and PowerPoint.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Deliver a faculty reporting portal showing weekly capstone team status.', status: 'confirmed', category: 'Deliverable' },
  { text: 'Set up a blog section with 3 initial article templates published in Markdown.', status: 'confirmed', category: 'Deliverable' },

  // ---- CONFIRMED: Feature ----
  { text: 'Users can sign in with email and password and reset their password via email.', status: 'confirmed', category: 'Feature' },
  { text: 'Include a shopping cart with promo code support and tax calculation.', status: 'confirmed', category: 'Feature' },
  { text: 'Add a searchable FAQ accordion and contact form sending alerts to sales.', status: 'confirmed', category: 'Feature' },
  { text: 'Support Stripe checkout with credit cards and Apple Pay.', status: 'confirmed', category: 'Feature' },
  { text: 'Customers should filter products by size, color, and price range.', status: 'confirmed', category: 'Feature' },
  { text: 'Send automated booking confirmation reminders 24 hours before appointments.', status: 'confirmed', category: 'Feature' },
  { text: 'Provide role-based dashboards for admins, managers, and regular members.', status: 'confirmed', category: 'Feature' },
  { text: 'Allow students to upload weekly progress PDFs with timestamped submission logs.', status: 'confirmed', category: 'Feature' },
  { text: 'Enable offline caching so field technicians can edit tickets without internet.', status: 'confirmed', category: 'Feature' },
  { text: 'Include CSV and PDF export buttons on the monthly analytics report page.', status: 'confirmed', category: 'Feature' },

  // ---- CONFIRMED: Constraint ----
  { text: 'Total fixed budget for this phase is $4,500 USD.', status: 'confirmed', category: 'Constraint' },
  { text: 'Budget is capped at INR 80,000 including tax.', status: 'confirmed', category: 'Constraint' },
  { text: 'The app must comply with GDPR consent rules and WCAG 2.1 AA contrast.', status: 'confirmed', category: 'Constraint' },
  { text: 'Maximum two rounds of visual revisions are included in this scope.', status: 'confirmed', category: 'Constraint' },
  { text: 'Only use royalty-free assets and open-source packages with MIT licenses.', status: 'confirmed', category: 'Constraint' },
  { text: 'Support desktop Chrome, Safari, and mobile browsers down to 360px width.', status: 'confirmed', category: 'Constraint' },
  { text: 'Payment cap is €3,000 for design and frontend implementation combined.', status: 'confirmed', category: 'Constraint' },
  { text: 'Keep hosting costs under $25 per month during the initial beta.', status: 'confirmed', category: 'Constraint' },

  // ---- CONFIRMED: Date ----
  { text: 'Final launch date is March 15, 2027.', status: 'confirmed', category: 'Date' },
  { text: 'First wireframe review is scheduled for 12 January 2027.', status: 'confirmed', category: 'Date' },
  { text: 'Complete development and QA within 6 weeks from kickoff.', status: 'confirmed', category: 'Date' },
  { text: 'The capstone report must be submitted before 30 April 2027.', status: 'confirmed', category: 'Date' },
  { text: 'Beta deployment goes live on June 10, 2027 ahead of the trade show.', status: 'confirmed', category: 'Date' },
  { text: 'Kickoff meeting is on Monday and milestone one is due in 14 days.', status: 'confirmed', category: 'Date' },
  { text: 'Target delivery window is 4 weeks after final copy sign-off.', status: 'confirmed', category: 'Date' },
  { text: 'Hard deadline is October 1, 2027 for public release.', status: 'confirmed', category: 'Date' },

  // ---- CONFIRMED: Responsibility ----
  { text: 'Our marketing team will provide all final copy and product photography.', status: 'confirmed', category: 'Responsibility' },
  { text: 'The client will purchase the domain name and manage DNS records.', status: 'confirmed', category: 'Responsibility' },
  { text: 'Your agency is responsible for UI design, development, and deployment.', status: 'confirmed', category: 'Responsibility' },
  { text: 'Our faculty advisor will review and approve each milestone report.', status: 'confirmed', category: 'Responsibility' },
  { text: 'The founder will sign off on wireframes within two business days.', status: 'confirmed', category: 'Responsibility' },
  { text: 'Client engineering team handles backend database backups and monitoring.', status: 'confirmed', category: 'Responsibility' },

  // ---- CONFIRMED: Content ----
  { text: 'We already have 40 product SKUs, descriptions, and high-res photos ready.', status: 'confirmed', category: 'Content' },
  { text: 'Existing brand colors are #0F5C4D and #F5F7F4 with Inter typography.', status: 'confirmed', category: 'Content' },
  { text: 'Client will supply testimonial quotes and founder headshots before week two.', status: 'confirmed', category: 'Content' },
  { text: 'Translate all visible interface copy into English and Spanish.', status: 'confirmed', category: 'Content' },
  { text: 'Migrate the 25 existing blog posts from WordPress without losing slugs.', status: 'confirmed', category: 'Content' },
  { text: 'Product videos are hosted on Vimeo and ready to embed.', status: 'confirmed', category: 'Content' },

  // ---- CONFIRMED: Technical ----
  { text: 'Build the frontend in React with TypeScript and Tailwind CSS.', status: 'confirmed', category: 'Technical' },
  { text: 'Deploy the backend API on AWS with PostgreSQL and daily snapshots.', status: 'confirmed', category: 'Technical' },
  { text: 'Integrate Razorpay webhooks for payment verification and refunds.', status: 'confirmed', category: 'Technical' },
  { text: 'Use Firebase Authentication with Google sign-in and email verification.', status: 'confirmed', category: 'Technical' },
  { text: 'Store uploaded PDF documents in S3 with signed temporary URLs.', status: 'confirmed', category: 'Technical' },
  { text: 'Connect the contact form to HubSpot CRM via REST API.', status: 'confirmed', category: 'Technical' },

  // ---- CONFIRMED: Definition of Done ----
  { text: 'Project is accepted once Lighthouse performance exceeds 90 and zero P1 bugs remain.', status: 'confirmed', category: 'Definition of Done' },
  { text: 'Done means deployed to production, SSL active, and test checkout verified.', status: 'confirmed', category: 'Definition of Done' },
  { text: 'Acceptance requires passing unit tests and written approval from the director.', status: 'confirmed', category: 'Definition of Done' },
  { text: 'Handover is complete after documentation, repo transfer, and a 1-hour training call.', status: 'confirmed', category: 'Definition of Done' },
  { text: 'Sign-off happens after all 5 pages match Figma across mobile and desktop.', status: 'confirmed', category: 'Definition of Done' },
  { text: 'Complete when faculty rubric checklist achieves full pass on staging.', status: 'confirmed', category: 'Definition of Done' },

  // ---- UNCLEAR: Vague, subjective, unmeasurable wording ----
  { text: 'Make the design look really modern, sleek, and premium.', status: 'unclear', category: 'Deliverable' },
  { text: 'We want something clean, minimal, and eye-catching like Apple.', status: 'unclear', category: 'Deliverable' },
  { text: 'Keep the interface super simple and user-friendly for everyone.', status: 'unclear', category: 'Feature' },
  { text: 'Add a few smart dashboard features if possible later on.', status: 'unclear', category: 'Feature' },
  { text: 'Maybe include some AI recommendations or chatbot stuff.', status: 'unclear', category: 'Feature' },
  { text: 'The checkout flow should feel effortless, seamless, and intuitive.', status: 'unclear', category: 'Feature' },
  { text: 'We need this launched ASAP and as fast as possible.', status: 'unclear', category: 'Date' },
  { text: 'Probably launch sometime next month if everything goes smoothly.', status: 'unclear', category: 'Date' },
  { text: 'Let us try to wrap it up quickly when your schedule allows.', status: 'unclear', category: 'Date' },
  { text: 'Budget is tight and needs to stay very affordable and reasonable.', status: 'unclear', category: 'Constraint' },
  { text: 'Keep costs minimal—ideally cheap or whatever makes sense.', status: 'unclear', category: 'Constraint' },
  { text: 'It should be highly scalable, fast, and future-proof.', status: 'unclear', category: 'Technical' },
  { text: 'Use whatever modern tech stack works best and performs really well.', status: 'unclear', category: 'Technical' },
  { text: 'We will figure out the images and wording roughly next week.', status: 'unclear', category: 'Content' },
  { text: 'Someone on our side might send a few photos when ready.', status: 'unclear', category: 'Responsibility' },
  { text: 'Make the brand feel fresh, bold, trustworthy, and memorable.', status: 'unclear', category: 'Deliverable' },
  { text: 'Just make it look awesome and ready to impress investors.', status: 'unclear', category: 'Definition of Done' },
  { text: 'Performance should be lightning fast with smooth animations everywhere.', status: 'unclear', category: 'Technical' },
  { text: 'We can review it casually and approve once it feels right.', status: 'unclear', category: 'Definition of Done' },
  { text: 'A bunch of useful pages for our services and extra info.', status: 'unclear', category: 'Deliverable' },
  { text: 'Handle notifications, analytics, etc. as needed.', status: 'unclear', category: 'Feature' },
  { text: 'Roughly around a few thousand depending on how much work it is.', status: 'unclear', category: 'Constraint' },
  { text: 'Maybe the team can handle updates or maybe you can manage it.', status: 'unclear', category: 'Responsibility' },
  { text: 'Copy can be placeholder for now and we will polish it later.', status: 'unclear', category: 'Content' },
  { text: 'Kind of similar to Airbnb but simpler and faster.', status: 'unclear', category: 'Deliverable' },
  { text: 'Needs to convert really well and boost sales quickly.', status: 'unclear', category: 'Definition of Done' },
  { text: 'Make sure the mobile experience is really nice and polished.', status: 'unclear', category: 'Feature' },
  { text: 'Possibly add multi-language support if it is not too much trouble.', status: 'unclear', category: 'Feature' },

  // ---- CONFLICTING: Contradictions, opposing goals, impossible combos ----
  { text: 'Build a simple one-page static site with no backend, plus user accounts and custom checkout.', status: 'conflicting', category: 'Deliverable' },
  { text: 'Zero budget and free tools only, but integrate paid enterprise Salesforce and Stripe billing.', status: 'conflicting', category: 'Constraint' },
  { text: 'Launch the full marketplace platform by tomorrow with custom payment webhooks from scratch.', status: 'conflicting', category: 'Date' },
  { text: 'No database needed, yet users must save their order history and edit profiles.', status: 'conflicting', category: 'Technical' },
  { text: 'We want a minimal brochure site with just two sections, plus a blog, LMS, and member portal.', status: 'conflicting', category: 'Deliverable' },
  { text: 'Completely offline-only app that also syncs live real-time inventory every second.', status: 'conflicting', category: 'Technical' },
  { text: 'Deadline is Friday this week, however stakeholder review will not happen until next month.', status: 'conflicting', category: 'Date' },
  { text: 'We will supply zero content, yet all pages must be live with final approved copy at launch.', status: 'conflicting', category: 'Content' },
  { text: 'Strict fixed scope with no changes, but leave features completely flexible during development.', status: 'conflicting', category: 'Constraint' },
  { text: 'Do not collect any personal user data, but require phone verification and shipping addresses.', status: 'conflicting', category: 'Constraint' },
  { text: 'Must be strictly read-only dashboard while also supporting inline editing and approvals.', status: 'conflicting', category: 'Feature' },
  { text: 'Keep it entirely anonymous without login, yet show personalized role-based admin panels.', status: 'conflicting', category: 'Feature' },
  { text: 'Budget is $500 total, but we need native iOS, Android, web dashboard, and AI recommendations.', status: 'conflicting', category: 'Constraint' },
  { text: 'Do not use any third-party APIs, yet connect Google Maps, Stripe payments, and Twilio SMS.', status: 'conflicting', category: 'Technical' },
  { text: 'Client owns all content decisions, however developer must write and approve legal terms alone.', status: 'conflicting', category: 'Responsibility' },
  { text: 'Ship in 24 hours with zero bugs, full automated test coverage, and WCAG AAA audit.', status: 'conflicting', category: 'Definition of Done' },
  { text: 'Start immediately today, but wait to sign off on the brand palette until next quarter.', status: 'conflicting', category: 'Date' },
  { text: 'No redesign to existing layout allowed, yet make it look completely transformed and modern.', status: 'conflicting', category: 'Deliverable' },

  // ---- MISSING: Absent or explicitly unsettled project decisions ----
  { text: 'No launch deadline or target delivery date has been agreed yet.', status: 'missing', category: 'Date' },
  { text: 'Budget range is still to be confirmed internally by finance.', status: 'missing', category: 'Constraint' },
  { text: 'Exact number of pages and final sitemap have not been provided.', status: 'missing', category: 'Deliverable' },
  { text: 'Unclear who will write final website copy and supply photography.', status: 'missing', category: 'Content' },
  { text: 'Hosting provider, domain ownership, and SSL renewal responsibility are unspecified.', status: 'missing', category: 'Responsibility' },
  { text: 'Payment gateway and supported currencies are not defined yet.', status: 'missing', category: 'Technical' },
  { text: 'Acceptance criteria and final sign-off owner are not stated in the request.', status: 'missing', category: 'Definition of Done' },
  { text: 'Shipping regions, courier integrations, and return policy are missing.', status: 'missing', category: 'Constraint' },
  { text: 'Missing decision on whether existing customer accounts need to be migrated.', status: 'missing', category: 'Technical' },
  { text: 'Target user roles and permission matrix have not been specified.', status: 'missing', category: 'Feature' },
  { text: 'No mention of post-launch maintenance, bug-fix warranty, or SLA.', status: 'missing', category: 'Responsibility' },
  { text: 'Evaluation rubric and faculty formatting template are not attached.', status: 'missing', category: 'Definition of Done' },
  { text: 'App Store and Google Play developer account ownership is not mentioned.', status: 'missing', category: 'Responsibility' },
  { text: 'No brand assets, logo files, or color palette have been supplied.', status: 'missing', category: 'Content' },
  { text: 'Required authentication method and SSO provider remain undecided.', status: 'missing', category: 'Technical' },
  { text: 'Number of design revision rounds and feedback turnaround SLA are omitted.', status: 'missing', category: 'Constraint' },
  { text: 'Analytics tracking events and privacy compliance requirements are unspecified.', status: 'missing', category: 'Technical' },
  { text: 'Target audience demographics and primary success metric are missing.', status: 'missing', category: 'Definition of Done' },
  { text: 'Who owns the cloud server account and pays monthly hosting bills is not settled.', status: 'missing', category: 'Responsibility' },
  { text: 'Final video assets, icons, and product photography have not been supplied.', status: 'missing', category: 'Content' },
  { text: 'Staging URL, CI/CD pipeline, and backup schedule are unspecified.', status: 'missing', category: 'Technical' },
  { text: 'Browser support matrix and mobile screen-size targets are not listed.', status: 'missing', category: 'Constraint' },
  { text: 'Interim milestone dates and review checkpoints are missing from the brief.', status: 'missing', category: 'Date' },
  { text: 'Design approver before engineering starts is not specified.', status: 'missing', category: 'Responsibility' },
  { text: 'Launch-ready sign-off criteria and final acceptance remain undefined.', status: 'missing', category: 'Definition of Done' },
  { text: 'Final logo SVG, font files, and approved hex palette have not been shared.', status: 'missing', category: 'Content' },
  { text: 'Exact pages and header navigation links are still undecided.', status: 'missing', category: 'Deliverable' },
  { text: 'Guest checkout versus mandatory customer accounts is not decided yet.', status: 'missing', category: 'Feature' },
];

export const SEED_TEMPLATE_EXAMPLES: TemplateTrainingExample[] = [
  // general
  { text: 'We need a clean business website for our local consulting firm with about, services, and contact form.', templateId: 'general' },
  { text: 'Build a simple marketing brochure site for our architecture studio.', templateId: 'general' },
  { text: 'Redesign our dental clinic website with appointment request form and doctor bios.', templateId: 'general' },
  { text: 'Need a portfolio website to showcase photography projects and client testimonials.', templateId: 'general' },
  { text: 'Create a restaurant website featuring our menu, opening hours, and location map.', templateId: 'general' },
  { text: 'Company landing page to explain our logistics service and collect quote inquiries.', templateId: 'general' },
  { text: 'Event registration landing page with speaker schedule and FAQ section.', templateId: 'general' },
  { text: 'Nonprofit website to share our mission, team directory, and contact information.', templateId: 'general' },
  { text: 'Small law firm site with practice areas and consultation booking form.', templateId: 'general' },
  { text: 'Agency website refresh focusing on case studies and lead generation.', templateId: 'general' },

  // web_app
  { text: 'Build a SaaS web application with user authentication, team workspaces, and role-based dashboards.', templateId: 'web_app' },
  { text: 'Internal admin portal for managing client tickets, SLA timers, and CSV reports.', templateId: 'web_app' },
  { text: 'CRM web app with pipeline board, customer notes, REST API integration, and webhooks.', templateId: 'web_app' },
  { text: 'Analytics dashboard with PostgreSQL backend, charts, filters, and scheduled PDF reports.', templateId: 'web_app' },
  { text: 'Multi-tenant B2B web platform with SSO login, billing subscriptions, and audit logs.', templateId: 'web_app' },
  { text: 'HR leave tracking web app with manager approvals and Slack notifications.', templateId: 'web_app' },
  { text: 'Real-time project management web app with Kanban tasks, comments, and permissions.', templateId: 'web_app' },
  { text: 'Learning management system web app for instructors, quizzes, and student progress.', templateId: 'web_app' },
  { text: 'Browser-based invoice generator SaaS with workspace accounts and API access.', templateId: 'web_app' },
  { text: 'Inventory operations dashboard built in React with Node backend and role permissions.', templateId: 'web_app' },

  // ecommerce
  { text: 'Online clothing store with product catalog, size variants, shopping cart, and Stripe checkout.', templateId: 'ecommerce' },
  { text: 'E-commerce storefront selling handmade ceramics with shipping rates and coupon codes.', templateId: 'ecommerce' },
  { text: 'Shopify store migration with 150 SKUs, collections, Razorpay payment gateway, and order tracking.', templateId: 'ecommerce' },
  { text: 'Direct-to-consumer supplement shop with subscription checkout, taxes, and return policy.', templateId: 'ecommerce' },
  { text: 'Online electronics store featuring wishlist, product reviews, inventory sync, and COD.', templateId: 'ecommerce' },
  { text: 'Jewelry e-commerce site with high-res product zoom, cart, invoices, and courier integration.', templateId: 'ecommerce' },
  { text: 'Digital goods marketplace where buyers purchase and download templates via PayPal.', templateId: 'ecommerce' },
  { text: 'Bakery online ordering storefront with flat-rate local delivery and checkout flow.', templateId: 'ecommerce' },
  { text: 'Furniture store website with filtering by category, cart, promo codes, and shipping quotes.', templateId: 'ecommerce' },
  { text: 'Sell sneakers online with stock alerts, size chart, payment gateway, and refund handling.', templateId: 'ecommerce' },

  // mobile_app
  { text: 'Cross-platform iOS and Android mobile app MVP with push notifications and offline mode.', templateId: 'mobile_app' },
  { text: 'Fitness tracking app for React Native / Flutter published to App Store and Google Play.', templateId: 'mobile_app' },
  { text: 'Delivery driver mobile app with GPS tracking, camera proof of delivery, and TestFlight build.', templateId: 'mobile_app' },
  { text: 'Habit tracker iPhone and Android app with daily reminders and biometric login.', templateId: 'mobile_app' },
  { text: 'Restaurant ordering mobile app with push alerts, mobile wallet checkout, and QR scan.', templateId: 'mobile_app' },
  { text: 'Field inspection tablet and phone app working offline with automatic background sync.', templateId: 'mobile_app' },
  { text: 'Social community mobile app with feed, DMs, photo uploads, and Play Console release.', templateId: 'mobile_app' },
  { text: 'Meditation audio app for iOS and Android with offline downloads and subscriptions.', templateId: 'mobile_app' },
  { text: 'Event companion mobile app with schedule bookmarks, push notifications, and venue map.', templateId: 'mobile_app' },
  { text: 'Personal expense tracker phone app with receipt OCR scanning and monthly charts.', templateId: 'mobile_app' },

  // capstone
  { text: 'University capstone faculty reporting portal showing weekly team progress and grading rubric.', templateId: 'capstone' },
  { text: 'Final year computer science thesis project with advisor review milestones and viva defense.', templateId: 'capstone' },
  { text: 'Semester academic project proposal documenting problem statement, evaluation metrics, and citations.', templateId: 'capstone' },
  { text: 'Student team hackathon submission with faculty approval, dataset report, and demo deliverables.', templateId: 'capstone' },
  { text: 'College research portal tracking lab experiments, course rubric compliance, and peer review.', templateId: 'capstone' },
  { text: 'Graduate capstone report with methodology, benchmark results, and presentation slides.', templateId: 'capstone' },
  { text: 'Departmental reporting status dashboard for university faculty and course coordinators.', templateId: 'capstone' },
  { text: 'Undergraduate engineering senior design project with faculty sign-off and final poster.', templateId: 'capstone' },
  { text: 'Academic literature review and prototype deliverable graded against course outcomes.', templateId: 'capstone' },
  { text: 'Campus innovation lab project requiring weekly logs, rubric mapping, and supervisor feedback.', templateId: 'capstone' },

  // branding
  { text: 'Design a logo, color palette, typography pairing, and brand guidelines PDF for our coffee shop.', templateId: 'branding' },
  { text: 'Complete visual identity redesign including primary mark, submarks, and social media kit.', templateId: 'branding' },
  { text: 'Brand refresh for our fintech startup with style guide, iconography, and pitch deck templates.', templateId: 'branding' },
  { text: 'Minimalist wordmark logo and stationery package including business cards and letterhead.', templateId: 'branding' },
  { text: 'Packaging design and brand identity system for an organic skincare product line.', templateId: 'branding' },
  { text: 'Create vector SVG logo suite, dark/light variations, and tone-of-voice brand book.', templateId: 'branding' },
  { text: 'Rebrand our consultancy with fresh visual identity, color tokens, and LinkedIn banners.', templateId: 'branding' },
  { text: 'Event branding kit with festival logo, poster layouts, badge designs, and print-ready files.', templateId: 'branding' },
  { text: 'Logo exploration with 3 concepts, 2 revision rounds, and final Adobe Illustrator source files.', templateId: 'branding' },
  { text: 'Visual style guide covering typography scale, brand voice, photography moodboard, and marks.', templateId: 'branding' },
];

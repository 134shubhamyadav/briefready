import { runMockAnalysis } from './mockEngine';

export const SAMPLE_REQUESTS = [
  {
    id: 'sample_vague',
    label: 'Vague Website Request',
    tag: 'Classic Ambiguous',
    title: 'Modern Company Website',
    clientName: 'Northstar Advisory',
    text: `Hey! We need you to build a modern website quickly for our consulting business. Keep it simple, clean, and user-friendly so clients feel confident reaching out. We want it ASAP—let us know when you can start!`,
  },
  {
    id: 'sample_booking',
    label: 'Dental Clinic Booking Site',
    tag: 'Mixed Detail',
    title: 'SmileCare Booking Website',
    clientName: 'SmileCare Dental',
    text: `Hi team, we're looking for a redesign of our website for local patients with Home, About, Services, and Contact pages. It needs an online booking workflow, a contact form, and mobile-friendly responsive support. We will provide all photos and logo assets, and the site needs to go live by May 15, 2027. Please make it look modern and professional with basic SEO setup. Let's keep it affordable and fast.`,
  },
  {
    id: 'sample_ecommerce',
    label: 'Artisan Storefront MVP',
    tag: 'Rich Scope',
    title: 'RoastCraft Online Store',
    clientName: 'RoastCraft Coffee',
    text: `We want an e-commerce storefront built on Shopify targeting specialty coffee customers. Required pages include Home, Product pages, About, FAQ, and Checkout with Stripe payment integration and Google Analytics tracking. Budget is around $3,500–$4,500 and we need delivery within 6 weeks. Our team will write all product copy and supply photography. Handoff is ready when deployed to our domain with a 30-minute walkthrough. Make the homepage feel clean and scalable for future subscriptions.`,
  },
];

export const MOCK_EXTRACTED_DOC_PREVIEWS = {
  pdf: `Client Project Request (Extracted Preview — Demo Mode)

We are planning a new marketing landing page and lead capture form for our B2B SaaS launch. The page should include Hero, Features, Pricing, FAQ, and Contact Form sections, built in React and deployed to Vercel.

Target audience: startup founders and operations teams.
We will provide the final copy, product screenshots, and logo files.
Deadline: June 10, 2027.
Budget is up to $2,800.

Please make it look modern, clean, and fast, and launch as soon as possible after review.`,
  docx: `Project Inquiry Brief (Extracted Preview — Demo Mode)

Overview: Build a simple, modern portfolio website and booking page for an independent architectural studio.

Must-haves:
- Home, Projects gallery, About, and Contact page
- Appointment booking workflow for consultations
- Responsive mobile support

Timeline: Needed quickly before next quarter's trade show.
Note: Content ownership, hosting provider, and exact approval criteria have not been finalized yet.`,
};

export function createSeedProjects() {
  const now = Date.now();
  const sampleOne = runMockAnalysis({
    sourceText: SAMPLE_REQUESTS[0].text,
    title: SAMPLE_REQUESTS[0].title,
    clientName: SAMPLE_REQUESTS[0].clientName,
    inputType: 'text',
  });
  sampleOne.id = 'proj_seed_northstar';
  sampleOne.createdAt = new Date(now - 1000 * 60 * 60 * 3).toISOString();
  sampleOne.updatedAt = new Date(now - 1000 * 60 * 45).toISOString();

  const sampleTwo = runMockAnalysis({
    sourceText: SAMPLE_REQUESTS[1].text,
    title: SAMPLE_REQUESTS[1].title,
    clientName: SAMPLE_REQUESTS[1].clientName,
    inputType: 'docx',
    fileName: 'smilecare-inquiry.docx',
  });
  sampleTwo.id = 'proj_seed_smilecare';
  sampleTwo.createdAt = new Date(now - 1000 * 60 * 60 * 28).toISOString();
  sampleTwo.updatedAt = new Date(now - 1000 * 60 * 60 * 6).toISOString();

  const sampleThree = runMockAnalysis({
    sourceText: SAMPLE_REQUESTS[2].text,
    title: SAMPLE_REQUESTS[2].title,
    clientName: SAMPLE_REQUESTS[2].clientName,
    inputType: 'pdf',
    fileName: 'roastcraft-rfp.pdf',
  });
  sampleThree.id = 'proj_seed_roastcraft';
  sampleThree.status = 'ready';
  sampleThree.createdAt = new Date(now - 1000 * 60 * 60 * 72).toISOString();
  sampleThree.updatedAt = new Date(now - 1000 * 60 * 60 * 20).toISOString();

  return [sampleOne, sampleTwo, sampleThree];
}

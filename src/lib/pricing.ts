// Pricing constants — safe to import in both client and server components
// Featured is the only paid plan on sale. Premium is kept (here, in the database and in the PayPal
// routes) so it can be offered again later, but nothing on the site links to it.
export const PRICING = {
  FEATURED: { amount: "29.00", label: "Featured", description: "PetBedNStay Featured Listing — 30 days" },
  PREMIUM:  { amount: "59.00", label: "Premium",  description: "PetBedNStay Premium Listing — 30 days"  },
} as const;

/** Photos shown on a Featured listing. Promised on the pricing page, so keep the two in step. */
export const FEATURED_PHOTO_LIMIT = 10;

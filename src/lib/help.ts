export type PolicySection = { heading?: string; body: string[] };
export type Policy = { updated: string; sections: PolicySection[] };
export type HelpContent = {
  contactEmail: string | null;
  topics: { q: string; a: string | null }[];
  privacy: Policy | null;
  terms: Policy | null;
  shipping: Policy | null;
  refunds: Policy | null;
};

// Send a Call rules from the owner, Dec 8: 90 days to claim, unclaimed value becomes store credit, no refunds.
// Owner, Dec 16: purchases are "orders" in the policies; "Call" stays only for the Send a Call gift.
const updated = "Dec 17, 2026";
const email = "Boujiecallsupport@gmail.com";

// The owner's answers go here. A page and its footer link go live only once its text exists (Alex, 2026-11-13).
const content: HelpContent = {
  contactEmail: email,
  topics: [
    {
      q: "How long does shipping take?",
      a: "We process orders within 1 business day. After that, estimated delivery is 3 to 7 business days for standard shipping ($10, free on $70 or more) and 1 to 3 business days for expedited ($18). We ship within the United States.",
    },
    {
      q: "What is your returns policy?",
      a: `Because our pieces are intimates, all orders are final: no returns, refunds or exchanges. If we sent the wrong piece, size or color, left something out, or your piece arrived damaged or defective, email ${email} within 7 days of delivery and we will make it right.`,
    },
    {
      q: "Is shipping free?",
      a: "Standard shipping is $10 and free on orders of $70 or more. It is included with our gift boxes. Expedited shipping is $18.",
    },
    {
      q: "Do you ship outside the United States?",
      a: "No. We ship within the United States only.",
    },
    {
      q: "Can I cancel or change my order?",
      a: `All orders are final, so we cannot cancel or refund an order once it is placed. If the shipping address needs a correction, email ${email} as soon as you can: we cannot change it once an order ships.`,
    },
    {
      q: "What are the pieces made of?",
      a: "The Slip Dress, The Boujie Set and The Romper are all made of 76% nylon and 24% spandex.",
    },
    {
      q: "How do I find my size?",
      a: "Every product page has a Size guide with the garment measurements in inches and cm. The fabric stretches, so each size fits a body a little larger than its numbers. The Boujie Set guide has one table for the top and one for the shorts.",
    },
    {
      q: "What is the difference between Send a Box and Send a Call?",
      a: "Both send one of our gift boxes with your note. With Send a Box, you choose everything: their pieces, sizes and colors, and you enter their address at checkout. We ship it straight to them. With Send a Call (coming soon), you choose their pieces, they get a private link to pick their own color, size and address, and we ship it once they claim it.",
    },
    {
      q: "Do I need their address to send a gift?",
      a: "For Send a Box, yes: you enter it at checkout. For Send a Call, no: you give us their mobile number and email, and they choose their own color and size and enter their address when they open their private link, so the surprise stays a surprise.",
    },
    {
      q: "What if they never claim their gift?",
      a: "They have 90 days to claim it. We send one reminder email 48 hours after the link, and we email you on day 75 if it's still waiting, so you can resend it or send it to someone else. If it isn't claimed within 90 days, the full amount comes back to you as store credit that never expires and can be used on anything in the store. Calls are not refunded.",
    },
  ],
  refunds: {
    updated,
    sections: [
      {
        body: [
          "Every Boujie Call is made to feel personal. Because our pieces are intimates, all orders are final, and we do not offer returns, refunds or exchanges. This keeps every piece fresh, private and hers alone.",
          "This applies to Send a Call, Send a Box and everything sent directly to you. Changes of mind, size or color choices, and orders already placed are not eligible for a refund, exchange or cancellation. Please take a moment with our size charts before you choose.",
          "A Send a Call that isn't claimed within 90 days is not refunded: its full amount comes back to the sender as store credit that never expires.",
        ],
      },
      {
        heading: "If the mistake is ours",
        body: [
          "We will make it right if we sent the wrong piece, size or color, left something out, or your piece arrived damaged or defective.",
          `1. Email ${email} within 7 days of delivery.`,
          "2. Include your name, your order number and clear photos.",
          "3. Keep the piece unworn and unwashed, with its tags and packaging.",
          "Once we confirm the mistake, we will send a replacement. If a replacement is not available, we will refund you to your original payment method.",
          "If we cannot ship within the promised time, we will let you choose to wait or receive a refund. Nothing in this policy limits your rights under applicable law.",
        ],
      },
    ],
  },
  shipping: {
    updated,
    sections: [
      {
        body: [
          "We pack every order with care and ship within the United States.",
          "Standard: $10, estimated delivery 3 to 7 business days after processing.",
          "Expedited: $18, estimated delivery 1 to 3 business days after processing.",
          "Standard shipping is free on $70 or more and included with gift boxes.",
        ],
      },
      {
        heading: "Processing",
        body: [
          "We process orders within 1 business day. Orders placed after noon Eastern time, on weekends or on holidays may begin processing the next business day. We email tracking once your order ships.",
        ],
      },
      {
        heading: "Delivery options",
        body: [
          "Send a Call: you choose the pieces, and we send them a private link to choose their color, size and address. They have 90 days to claim it, and it ships after they do.",
          "Send a Box: you choose her size and color, and we ship straight to her address.",
        ],
      },
      {
        heading: "Holiday cutoffs",
        body: [
          "For estimated arrival by December 24, 2026, place standard orders by December 14 and expedited orders by December 18, before noon Eastern time. A Send a Call must also be claimed by that date. Holiday delivery is not guaranteed.",
        ],
      },
      {
        heading: "Addresses and delays",
        body: [
          "Please check the address carefully. Contact us quickly if it needs a correction, as we cannot change it once an order ships. Delivery times are estimates and may be affected by carriers, weather or other events outside our control.",
          `If your package is lost, delayed or damaged, email ${email} and we will help.`,
        ],
      },
    ],
  },
  terms: {
    updated,
    sections: [
      {
        body: [
          'Welcome to Boujie Call. These terms apply when you visit our website, place an order, or receive or claim a gift. "We", "us" and "our" mean Boujie Call LLC. By using our services, you agree to these terms, our shipping policy, our refunds and exchanges policy and our privacy policy.',
        ],
      },
      {
        heading: "1. Who may use our services",
        body: [
          "You must be at least 18, or the age of majority where you live. The information you give us must be accurate and complete.",
        ],
      },
      {
        heading: "2. Our pieces",
        body: [
          "We work to show colors and details accurately, but screens differ. Sizes are measured by hand and may vary slightly. Availability may be limited, and we may change or retire any piece.",
        ],
      },
      {
        heading: "3. Prices and payment",
        body: [
          "Prices are in US dollars. Taxes and shipping are added where they apply. You may only use a payment method you are authorized to use. We may decline or cancel an order because of an error, suspected fraud or lack of availability. If we cancel a paid order, we refund it.",
        ],
      },
      {
        heading: "4. Send a Call and Send a Box",
        body: [
          "The sender is responsible for giving the correct mobile number, email or shipping address and for having permission to share them. With Send a Call, the recipient has 90 days to claim. If a Call is not claimed in time, its full value returns to the sender as store credit that never expires; unclaimed Calls are not refunded. Keep claim links private.",
        ],
      },
      {
        heading: "5. Personal notes",
        body: [
          "You are responsible for what you write. Notes may not be unlawful, threatening, harassing or hateful, or violate anyone's rights. We may decline or cancel an order that breaks this rule.",
        ],
      },
      {
        heading: "6. Our content",
        body: [
          "The Boujie Call name, logos, designs, photos, videos and text belong to us or our licensors. Do not copy or use them without written permission.",
        ],
      },
      {
        heading: "7. Acceptable use",
        body: [
          "Do not use our services unlawfully, interfere with the website, collect other people's information, send spam or pretend to be someone else.",
        ],
      },
      {
        heading: "8. Disclaimer",
        body: [
          'To the extent the law allows, our website and services are provided "as is" and "as available", without implied warranties.',
        ],
      },
      {
        heading: "9. Limitation of liability",
        body: [
          "To the extent the law allows, we are not liable for indirect, incidental or consequential damages. Our total liability for any claim is limited to the amount you paid for the order involved.",
        ],
      },
      {
        heading: "10. Governing law",
        body: [
          "Michigan law governs these terms, without regard to conflict-of-law rules. This does not remove consumer protections that apply where you live.",
        ],
      },
      {
        heading: "11. Changes and general terms",
        body: [
          "We may update these terms and will post the new date here. Changes do not apply to orders already placed. If any part is unenforceable, the rest remains in effect.",
        ],
      },
      {
        heading: "12. Text messages",
        body: [
          "By signing up, you agree to receive recurring marketing texts from Boujie Call at the number you gave. Consent is not a condition of purchase. Message frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help.",
        ],
      },
      { heading: "13. Contact us", body: [email] },
    ],
  },
  privacy: {
    updated,
    sections: [
      {
        body: [
          "This policy explains what Boujie Call LLC collects when you use our website, place an order, or receive or claim a gift, and the choices you have.",
        ],
      },
      {
        heading: "What we collect",
        body: [
          "Contact details, such as name, email, phone, billing and shipping address.",
          "Payment and order details.",
          "Recipient details and personal notes that a sender gives us.",
          "Messages you send us.",
          "Device and website usage information, including through cookies.",
          "We collect this from you, from senders, automatically through our website and from our service providers.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          "We use it to deliver orders, take payments, send claim links and updates, answer you, improve our services, send marketing, prevent fraud and meet legal duties.",
        ],
      },
      {
        heading: "When we share it",
        body: [
          "We share it with companies that help us with hosting, payments, delivery, email, support and analytics, and with advertising and marketing partners. Mobile numbers are not shared with marketing partners. We may also share it with your permission, to meet legal duties, to protect rights or as part of a business sale.",
          "Our store is hosted by Shopify, which also processes information to run and improve its services. Learn more at the Shopify privacy portal.",
        ],
      },
      {
        heading: "Text messages",
        body: [
          "If you sign up for texts, we use your number only to send the messages you asked for. We do not sell or share your mobile number or text consent with third parties or affiliates for their marketing.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "Depending on where you live, you may ask to access, correct, delete or receive a copy of your information. You may also opt out of sale or sharing for targeted advertising. Where required, we treat a Global Privacy Control signal as an opt-out.",
          "You can unsubscribe from marketing emails at any time, and reply STOP to end texts. We may verify your identity before acting on a request. We will not treat you unfairly for using your rights, and you may appeal our decision by emailing us.",
        ],
      },
      {
        heading: "Children",
        body: [
          "Our services are not for children, and we do not knowingly collect their information. Contact us to have it deleted.",
        ],
      },
      {
        heading: "Security and retention",
        body: [
          "No security measure is perfect. We keep information only as long as needed to provide our services, resolve disputes and meet legal duties.",
        ],
      },
      {
        heading: "Other locations, changes and contact",
        body: [
          `Your information may be processed outside your state or country. We will post updates here with a new date. Questions and requests go to ${email}.`,
        ],
      },
    ],
  },
};

export const getHelp = () => content;

export function helpLinks(c: HelpContent) {
  return [
    c.contactEmail && { href: "/help", label: "Help" },
    c.privacy && { href: "/privacy", label: "Privacy Policy" },
    c.terms && { href: "/terms", label: "Terms of Service" },
    c.shipping && { href: "/shipping", label: "Shipping Policy" },
    c.refunds && { href: "/refunds", label: "Refunds and Exchanges" },
  ].filter((l): l is { href: string; label: string } => !!l);
}

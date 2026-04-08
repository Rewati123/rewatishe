"use client";

import Link from "next/link";
import {
  Store,
  Sparkles,
  Shield,
  Megaphone,
  Users,
  BarChart3,
  Globe,
  Truck,
  Coins,
  CheckCircle2,
  Tag,
  MessageCircle,
  Headphones,
  ExternalLink,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import FullWidthLayout from "@/components/layout/FullWidthLayout";
import GoBackHeader from "@/components/layout/headers/GoBackHeader";
import CreateShopButton from "@/components/create-shop-button";

export default function CurateShop() {
  const benefits = [
    {
      icon: Coins,
      title: "No platform fees",
      desc: "SHECONOMY charges no listing fees or commissions on your sales.",
    },
    {
      icon: Sparkles,
      title: "Direct payments",
      desc: "Buyers pay you directly via your own payment method or gateway.",
    },
    {
      icon: Megaphone,
      title: "Own your brand",
      desc: "Launch your free webstore and promote your business globally under SHECONOMY.",
    },
    {
      icon: Shield,
      title: "You control policies",
      desc: "Set your own payment, shipping, returns, and refunds policies.",
    },
    {
      icon: Users,
      title: "Global reach",
      desc: "Source from and sell to buyers worldwide with inclusive access.",
    },
    {
      icon: BarChart3,
      title: "Community & networking",
      desc: "Leverage ALL, WEF, and WICCI ecosystems for visibility and growth.",
    },
  ];

  const steps = [
    {
      step: 1,
      title: "Create your shop",
      desc: "Claim your shop name, set up your public profile and get your web address under SHECONOMY.",
      icon: Store,
    },
    {
      step: 2,
      title: "Upload products/services",
      desc: "Add your offerings, set pricing, and configure your payment method or contact details.",
      icon: Sparkles,
    },
    {
      step: 3,
      title: "Buyers buy & pay direct",
      desc: "If online payments are enabled, buyers use Add to Cart/Buy Now. Otherwise they contact you directly.",
      icon: Megaphone,
    },
  ];

  const faqs = [
    {
      q: "Is SHECONOMY free?",
      a: "Yes. It's free to create and host your webstore. SHECONOMY does not charge listing fees or commissions.",
    },
    {
      q: "How do buyers pay me?",
      a: "Buyers pay you directly using your own payment method or gateway linked on your store. Funds are not collected by SHECONOMY.",
    },
    {
      q: "Who can sell on SHECONOMY?",
      a: "Women-led businesses and entrepreneurs, including freelancers, companies, resellers, partnerships, trading companies and NGOs.",
    },
    {
      q: "What if online payments are not enabled?",
      a: "If Add to Cart/Buy Now are not visible, buyers can contact you directly via your store's Contact Us tab or message box next to listings.",
    },
    {
      q: "Does SHECONOMY handle shipping/returns?",
      a: "No. Sellers ship directly and manage delivery, returns, refunds and local compliance based on their own policies.",
    },
  ];

  return (
    <>
      <GoBackHeader title="Curate Shop" />
      <FullWidthLayout
        className="min-h-screen bg-white"
        padded
        centered={false}
      >
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-50">
          <div className="w-full px-4 py-10 sm:py-12 lg:py-16">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <div className="inline-flex items-center space-x-2 rounded-full bg-white/80 px-3 py-1 text-sm text-pink-700 ring-1 ring-pink-200 backdrop-blur">
                  <Sparkles className="h-4 w-4" />
                  <span>Everywoman a Businesswoman</span>
                </div>
                <h1 className="mt-4 text-4xl font-bold leading-tight text-gray-900 sm:text-5xl">
                  SHECONOMY: Free webstores for women worldwide
                </h1>
                <p className="mt-4 max-w-xl text-lg text-gray-700">
                  Open and host your own webstore for free. Sell goods and
                  services directly to buyers across the globe. No
                  intermediaries, no commissions, no fees. Buyers buy and pay
                  you directly.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <CreateShopButton
                    variant="gradient"
                    size="lg"
                    className="w-full sm:w-auto"
                    showIcon={true}
                  >
                    Create Your Shop
                  </CreateShopButton>
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                    <CheckCircle2 className="h-4 w-4 text-pink-600" />
                    <span>No listing fees</span>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-6">
                  <div className="text-left">
                    <p className="text-2xl font-bold text-gray-900">0%</p>
                    <p className="text-sm text-gray-600">Commissions</p>
                  </div>
                  <div className="text-left">
                    <p className="text-2xl font-bold text-gray-900">Free</p>
                    <p className="text-sm text-gray-600">Hosting</p>
                  </div>
                  <div className="text-left">
                    <p className="text-2xl font-bold text-gray-900">Direct</p>
                    <p className="text-sm text-gray-600">Buyer payments</p>
                  </div>
                </div>
              </div>

              <div className="relative hidden overflow-hidden rounded-2xl shadow-xl ring-1 ring-gray-200 lg:block">
                <img
                  alt="Curated products collage"
                  src="/banner1.jfif"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-white/30" />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="w-full px-4 py-12 sm:py-16">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              How it works
            </h2>
            <Link href="#faqs" className="text-pink-600 hover:text-pink-700">
              Questions? Read FAQs
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map(({ step, title, desc, icon: Icon }) => (
              <div
                key={step}
                className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-4 inline-flex items-center rounded-full bg-pink-50 px-3 py-1 text-sm font-medium text-pink-700">
                  Step {step}
                </div>
                <Icon className="mb-3 h-6 w-6 text-pink-600" />
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits */}
        <section className="bg-gray-50">
          <div className="w-full px-4 py-12 sm:py-16">
            <h2 className="mb-8 text-3xl font-bold text-gray-900 sm:text-4xl">
              Why curate with us
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {benefits.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="relative rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <Icon className="h-6 w-6 text-pink-600" />
                  <h3 className="mt-3 text-lg font-semibold text-gray-900">
                    {title}
                  </h3>
                  <p className="mt-2 text-gray-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tools to help you succeed */}
        <section className="w-full px-4 py-12 sm:py-16">
          <h2 className="mb-8 text-3xl font-bold text-gray-900 sm:text-4xl">
            Tools to help you succeed
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Megaphone,
                title: "Marketing boosts",
                desc: "Built‑in share links and promo tools to grow your audience.",
              },
              {
                icon: BarChart3,
                title: "Performance analytics",
                desc: "Understand clicks, conversions, and top‑selling picks.",
              },
              {
                icon: MessageCircle,
                title: "Community engagement",
                desc: "Let followers comment and follow your collections.",
              },
              {
                icon: Headphones,
                title: "Dedicated support",
                desc: "Get help when you need it with priority assistance.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <Icon className="h-6 w-6 text-pink-600" />
                <h3 className="mt-3 text-lg font-semibold text-gray-900">
                  {title}
                </h3>
                <p className="mt-2 text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Popular categories to curate */}
        <section className="bg-gray-50">
          <div className="w-full px-4 py-12 sm:py-16">
            <h2 className="mb-6 text-3xl font-bold text-gray-900 sm:text-4xl">
              Popular categories to curate
            </h2>
            <div className="flex flex-wrap gap-3">
              {[
                "Home & Living",
                "Fashion",
                "Beauty & Wellness",
                "Gadgets",
                "Art & Craft",
                "Digital Products",
                "Office & Productivity",
                "Gifts",
                "Kids & Baby",
                "Sustainable Picks",
              ].map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700"
                >
                  <Tag className="h-4 w-4 text-pink-600" />
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Earnings & Fees */}
        <section className="w-full px-4 py-12 sm:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="rounded-2xl bg-gradient-to-br from-pink-600 to-purple-600 p-8 text-white shadow-xl">
              <h3 className="text-2xl font-bold">Simple, transparent model</h3>
              <p className="mt-2 text-white/90">
                Always free to host. No commissions or intermediaries. Buyers
                buy and pay you directly using your chosen payment method.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-6">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-sm text-white/80">Commissions</p>
                  <p className="text-3xl font-bold">0%</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-sm text-white/80">Hosting</p>
                  <p className="text-3xl font-bold">FREE</p>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-3">
                  <Globe className="h-6 w-6 text-pink-600" />
                  <h4 className="text-lg font-semibold text-gray-900">
                    Curate from anywhere
                  </h4>
                </div>
                <p className="mt-2 text-gray-600">
                  Pick across categories and brands available on the
                  marketplace.
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-3">
                  <Truck className="h-6 w-6 text-pink-600" />
                  <h4 className="text-lg font-semibold text-gray-900">
                    We handle fulfillment
                  </h4>
                </div>
                <p className="mt-2 text-gray-600">
                  Shipping, support, and payments are handled for you.
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-3">
                  <Shield className="h-6 w-6 text-pink-600" />
                  <h4 className="text-lg font-semibold text-gray-900">
                    Secure & trusted
                  </h4>
                </div>
                <p className="mt-2 text-gray-600">
                  Buyer protection and fraud checks keep your community safe.
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-6 w-6 text-pink-600" />
                  <h4 className="text-lg font-semibold text-gray-900">
                    Analytics that matter
                  </h4>
                </div>
                <p className="mt-2 text-gray-600">
                  See clicks, conversions, and top-selling picks at a glance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Who can buy */}
        <section className="w-full px-4 py-12 sm:py-16">
          <h2 className="mb-3 text-3xl font-bold text-gray-900 sm:text-4xl">
            Who can buy on SHECONOMY?
          </h2>
          <p className="text-gray-700">
            Everyone is welcome and encouraged to source directly from women
            worldwide on the platform.
          </p>
        </section>

        {/* Buying on SHECONOMY: How it works */}
        <section className="bg-gray-50">
          <div className="w-full px-4 py-12 sm:py-16">
            <h2 className="mb-6 text-3xl font-bold text-gray-900 sm:text-4xl">
              Buying on SHECONOMY: How it works
            </h2>
            <div className="space-y-3">
              {[
                "Using SHECONOMY is free. No fees or commissions are charged to buyers or collected by SHECONOMY.",
                "If a seller has enabled online payments, you will see Add to Cart and Buy Now next to products.",
                "If those buttons are not visible, contact the seller directly via their webstore Contact Us tab or the message box next to listings.",
                "Payment, shipping, returns and refunds are unique to each seller; read their policies and communicate freely before purchasing.",
              ].map((t) => (
                <div key={t} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-5 w-5 text-pink-600" />
                  <p className="text-gray-700">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Who can host */}
        <section className="w-full px-4 py-12 sm:py-16">
          <h2 className="mb-3 text-3xl font-bold text-gray-900 sm:text-4xl">
            Who can host a webstore?
          </h2>
          <p className="text-gray-700">
            Women who are individuals, freelancers, registered businesses,
            companies, authorised resellers, partnerships, trading companies,
            NGOs and more. The business need not be 100% women-owned but must be
            led by a woman who is a stakeholder.
          </p>
        </section>

        {/* Selling on SHECONOMY: How it works */}
        <section className="bg-gray-50">
          <div className="w-full px-4 py-12 sm:py-16">
            <h2 className="mb-6 text-3xl font-bold text-gray-900 sm:text-4xl">
              Selling on SHECONOMY: How it works
            </h2>
            <div className="space-y-3">
              {[
                "Get a digital dashboard to set up your website/webstore with your own address under SHECONOMY (e.g., yourname.sheconomy.in).",
                "Upload your story, About Us, Contact details and share content with the community.",
                "Upload products/services with pictures, details and prices.",
                "Upload your own promotional banners/flyers on your webstore.",
                "Provide payment details or link your own payment gateway (e.g., PayPal) to receive funds directly.",
                "You ship directly to the buyer and manage delivery, returns and local tax/legal compliance.",
                "Reach our massive global community to market and promote your store, learn, upskill and network.",
              ].map((t) => (
                <div key={t} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-5 w-5 text-pink-600" />
                  <p className="text-gray-700">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ecosystems you can be part of */}
        <section className="w-full px-4 py-12 sm:py-16">
          <h2 className="mb-6 text-3xl font-bold text-gray-900 sm:text-4xl">
            Ecosystems you can be part of
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: "ALL Ladies League (ALL)",
                desc: "A multinational movement of Sisters Beyond Borders fostering a worldwide web of women.",
                href: "https://www.aall.in",
              },
              {
                name: "Women Economic Forum (WEF)",
                desc: "Conversations, connections and collaborations through global editions and events.",
                href: "https://www.wef.org.in",
              },
              {
                name: "Women's Indian Chamber of Commerce & Industry (WICCI)",
                desc: "Independent National Business Chamber for Women driving policy recommendations.",
                href: "https://www.wicci.in",
              },
            ].map((e) => (
              <div
                key={e.name}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-gray-900">
                  {e.name}
                </h3>
                <p className="mt-2 text-gray-700">{e.desc}</p>
                <a
                  href={e.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-pink-600 hover:text-pink-700"
                >
                  Visit website
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Disclaimer */}
        <section className="w-full px-4 pb-4">
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
            <p className="text-sm">
              Important: SHECONOMY is a business web hosting service for women
              entrepreneurs to set up their webstore and reach out globally.
              SHECONOMY does not participate or mediate in direct transactions
              between buyers and sellers. All payments, shipping, returns and
              refunds are handled directly by sellers according to their
              policies.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faqs" className="w-full px-4 py-12 sm:py-16">
          <h2 className="mb-6 text-3xl font-bold text-gray-900">
            Frequently asked questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, idx) => (
              <AccordionItem key={idx} value={`item-${idx}`}>
                <AccordionTrigger className="text-left text-base font-medium text-gray-900">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-gray-700">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section className="mx-4 mb-16 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 p-8 text-center text-white ">
          <h3 className="text-3xl font-bold">Become a Curator</h3>
          <p className="mt-2 text-lg text-white/95">
            Share your favorite products and earn commissions on every sale.
          </p>
          <div className="mt-6">
            <CreateShopButton
              variant="default"
              size="md"
              className="bg-white text-pink-600 hover:bg-gray-100 border-2 border-white"
              showIcon={false}
            >
              Start Curating
            </CreateShopButton>
          </div>
        </section>
      </FullWidthLayout>
    </>
  );
}

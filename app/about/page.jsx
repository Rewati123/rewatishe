"use client";

import { 
  Globe, 
  Heart, 
  Users, 
  TrendingUp, 
  Award, 
  Sparkles,
  ArrowRight,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";

export default function AboutPage() {
  const features = [
    {
      icon: Globe,
      title: "Global Marketplace",
      description: "Connect with customers and clients worldwide through our platform",
      color: "text-blue-600"
    },
    {
      icon: Users,
      title: "B2B2C Platform",
      description: "Connect both with customers (B2C) and business partners (B2B)",
      color: "text-purple-600"
    },
    {
      icon: Heart,
      title: "Supportive Ecosystem",
      description: "Community support, mentoring, and continuing education for growth",
      color: "text-pink-600"
    },
    {
      icon: TrendingUp,
      title: "Empowerment Focus",
      description: "Sell, Scale, Succeed, Sustain, and Serve with confidence",
      color: "text-green-600"
    }
  ];

  const values = [
    "Free web hosting for women entrepreneurs",
    "E-commerce platform creation",
    "Global networking opportunities",
    "Peer exchange and mentoring",
    "Business growth support",
    "Financial independence pathway"
  ];

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 to-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-brand-600 to-brand-500 text-white py-20">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <Sparkles className="h-5 w-5" />
              <span className="text-sm font-medium">Welcome to SHEconomy</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Empowering Women
              <br />
              <span className="text-brand-200">Entrepreneurs Worldwide</span>
            </h1>
            <p className="text-xl md:text-2xl text-brand-100 max-w-3xl mx-auto mb-8">
              The World's First Free Web Hosting Platform for Women-Led Businesses
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/curate-shop">
                <Button size="lg" variant="secondary" className="gap-2">
                  Start Selling Today
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/shops">
                <Button size="lg" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  Explore Marketplace
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What is SHEconomy Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              What is SHEconomy?
            </h2>
            <div className="w-20 h-1 bg-brand-500 mx-auto rounded-full" />
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <div>
              <Card className="h-full border-2 hover:border-brand-400 transition-colors">
                <CardContent className="p-8">
                  <Award className="h-12 w-12 text-brand-600 mb-4" />
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Platform</h3>
                  <p className="text-gray-700 leading-relaxed">
                    <strong>SHEconomy</strong> enables women-led businesses to create their e-commerce platform, 
                    for showcasing and selling goods and services by women entrepreneurs, owners and partners 
                    across a variety of verticals, sectors and categories, and from all over the world - By Women, for All.
                  </p>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className="h-full border-2 hover:border-brand-400 transition-colors">
                <CardContent className="p-8">
                  <Globe className="h-12 w-12 text-brand-600 mb-4" />
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">B2B2C Excellence</h3>
                  <p className="text-gray-700 leading-relaxed">
                    <strong>SHEconomy</strong> is a B2B2C platform with both commerce and connections. 
                    It enables women entrepreneurs to connect with customers and clients globally (B2C), 
                    and helps them connect to other women-owned businesses and services as potential partners 
                    and collaborators (B2B).
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Vision & Mission */}
          <div className="bg-gradient-to-r from-brand-600 to-brand-500 rounded-2xl p-8 md:p-12 text-white mb-12">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Sparkles className="h-6 w-6" />
                  Our Vision
                </h3>
                <p className="text-brand-100 text-lg">
                  "Every woman a Businesswoman"
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="h-6 w-6" />
                  Our Mission
                </h3>
                <p className="text-brand-100 text-lg">
                  Empower and enable women entrepreneurs to "Sell, Scale, Succeed, Sustain, Serve"
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose SHEconomy?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              A comprehensive ecosystem designed for women entrepreneurs to thrive
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {features.map((feature, index) => (
              <div key={index}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <feature.icon className={`h-10 w-10 ${feature.color} mb-4`} />
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>

          {/* Values List */}
          <div>
            <Card>
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-6">What We Offer</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {values.map((value, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">{value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div>
            <Card className="bg-gradient-to-br from-brand-50 to-purple-50 border-2 border-brand-200">
              <CardContent className="p-8 md:p-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 text-center">
                  Powered by Global Networks
                </h2>
                <p className="text-lg text-gray-700 text-center mb-8 max-w-3xl mx-auto">
                  <strong>SHEconomy</strong> is brought to you by:{" "}
                  <a 
                    href="https://aall.in/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:text-brand-700 font-semibold underline"
                  >
                    ALL Ladies League
                  </a>{" "}
                  (ALL) and{" "}
                  <a 
                    href="https://www.wef.org.in/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:text-brand-700 font-semibold underline"
                  >
                    Women Economic Forum
                  </a>{" "}
                  (WEF): translating a Powerful Global Network into a{" "}
                  <a 
                    href="https://www.sheconomy.in/curate-shop" 
                    className="text-brand-600 hover:text-brand-700 font-semibold underline"
                  >
                    Powerful Global Marketplace
                  </a>.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Ecosystem Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div>
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                  A Supportive Ecosystem
                </h2>
                <p className="text-gray-700 leading-relaxed mb-6">
                  You will find here a supportive ecosystem that empowers our sellers and entrepreneurs 
                  with friendly community support offering peer exchange, networking, mentoring, learning 
                  and continuing education to ensure innovation, growth and well-being of the business 
                  and the women business owners.
                </p>
                <p className="text-gray-700 leading-relaxed">
                  By empowering listed women sellers to succeed and support, we enable them to inspire 
                  other women to believe in their capacity for creation and value creation; and integrate 
                  them on the path of financial independence and entrepreneurship.
                </p>
              </div>
              <div>
                <Card className="bg-white">
                  <CardContent className="p-8">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">The 5 C's of SHEconomy</h3>
                    <div className="space-y-4">
                      {["Commerce", "Community", "Connections", "Collaborations", "Consciousness"].map((item, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center">
                            <span className="text-brand-600 font-bold">{index + 1}</span>
                          </div>
                          <span className="text-lg font-semibold text-gray-800">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Purpose Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div>
            <Card className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
              <CardContent className="p-8 md:p-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-6 text-center">
                  Our Purpose & Commitment
                </h2>
                <div className="max-w-4xl mx-auto space-y-6 text-lg">
                  <p className="leading-relaxed">
                    We are a Purposeful Platform with a positive commitment to People and Planet, 
                    and are looking for Sellers who will help us make business a force of good.
                  </p>
                  <p className="leading-relaxed">
                    You will find here an eclectic and empowering ecosystem of Commerce, Community, 
                    Connections, Collaborations, and Consciousness to create a better world for all, 
                    through parity and gender balance in trade and rights.
                  </p>
                  <p className="leading-relaxed">
                    We are dedicated to offering a platform for equal opportunity and righteous prosperity 
                    with global wealth creation for all through the agency of women entrepreneurs.
                  </p>
                  <p className="text-xl font-bold text-center mt-8 text-purple-100">
                    When you empower a woman, you empower families, community, cultures and countries.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
              Ready to Start Your Journey?
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              Join thousands of women entrepreneurs building their businesses on SHEconomy
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/curate-shop">
                <Button size="lg" className="gap-2">
                  Create Your Shop
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/support">
                <Button size="lg" variant="outline">
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
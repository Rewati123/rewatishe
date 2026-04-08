import React, { useState } from "react";
import Link from "next/link";
import {
  FaFacebook,
  FaTwitter,
  FaInstagram,
  FaYoutube,
  FaLinkedin,
} from "react-icons/fa";
import { MdEmail, MdPhone, MdLocationOn } from "react-icons/md";
import EmailInput from "./ui/email-input";

const Footer = () => {
  const [email, setEmail] = useState("");

  const handleSubscribe = () => {
    if (email) {
      console.log("Subscribing email:", email);
      setEmail("");
    }
  };

  const footerSections = [
    {
      title: "Shop",
      links: [
        { label: "Marketplace", href: "/commerce" },
        { label: "Featured", href: "/commerce?filter=featured" },
        { label: "Best Sellers", href: "/commerce?filter=bestsellers" },
        { label: "Deals", href: "/commerce?filter=deals" },
        { label: "Trending", href: "/commerce?filter=trending" },
        { label: "All Shops", href: "/shops" },
        { label: "Categories", href: "/commerce" },
      ],
    },
    {
      title: "Sell",
      links: [
        { label: "Start Selling", href: "/create-shop" },
        { label: "Seller Dashboard", href: "/vendor/dashboard" },
        { label: "Create Listing", href: "/create-listing" },
        { label: "Seller Handbook", href: "/support?user_type=vendor" },
        { label: "Analytics", href: "/vendor/analytics" },
        { label: "Payment Settings", href: "/vendor/settings" },
        { label: "Prohibited Items", href: "/prohibited-items" },
      ],
    },
    {
      title: "Community",
      links: [
        { label: "Feed", href: "/community" },
        { label: "Network", href: "/community/network" },
        { label: "Messages", href: "/chat" },
        { label: "Jobs", href: "/community/jobs" },

        { label: "My Items", href: "/community/my-items/saved-posts" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "About Us", href: "/about" },
        { label: "Help Center", href: "/support" },
        { label: "Contact Us", href: "/support" },
        { label: "Track Your Order", href: "/tracking" },
        { label: "Returns & Exchanges", href: "/support" },
        { label: "Shipping Info", href: "/support" },
        { label: "Size Guide", href: "/support" },
        { label: "Delete Account", href: "/account-deletion-guide" },
      ],
    },
  ];

  return (
    <footer className="w-full bg-gray-50 border-t border-gray-200">
      {/* Main Footer Content - Full Width */}
      <div className="w-full py-12">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          {/* Top Section - Links Grid */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
            {/* Brand Column */}
            <div className="lg:col-span-1">
              <div className="mb-6">
                <Link
                  href="/"
                  className="text-2xl font-bold text-brand-600 hover:text-brand-700 transition-colors"
                >
                  SHEconomy
                </Link>
                <p className="mt-3 text-sm text-gray-600 leading-relaxed">
                  Empowering women entrepreneurs through social commerce. Shop,
                  connect, and grow together.
                </p>
              </div>

              {/* Social Media */}
              <div className="flex space-x-4">
                <Link
                  href="https://www.facebook.com/sheconomyglobal"
                  className="text-gray-400 hover:text-brand-500 transition-colors"
                  aria-label="Facebook"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaFacebook size={20} />
                </Link>
                <Link
                  href="https://x.com/sheconomyglobal"
                  className="text-gray-400 hover:text-brand-500 transition-colors"
                  aria-label="Twitter"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaTwitter size={20} />
                </Link>
                <Link
                  href="https://www.instagram.com/sheconomy.in/"
                  className="text-gray-400 hover:text-brand-500 transition-colors"
                  aria-label="Instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaInstagram size={20} />
                </Link>
                <Link
                  href="https://www.linkedin.com/company/she-conomy/"
                  className="text-gray-400 hover:text-brand-500 transition-colors"
                  aria-label="LinkedIn"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaLinkedin size={20} />
                </Link>
                <Link
                  href="https://www.youtube.com/@sheconomy_Global"
                  className="text-gray-400 hover:text-brand-500 transition-colors"
                  aria-label="YouTube"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaYoutube size={20} />
                </Link>
              </div>
            </div>

            {/* Links Columns */}
            {footerSections.map((section, index) => (
              <div key={index} className="lg:col-span-1">
                <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase mb-4">
                  {section.title}
                </h3>
                <ul className="space-y-3">
                  {section.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <Link
                        href={link.href}
                        className="text-sm text-gray-600 hover:text-brand-600 transition-colors duration-200"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Newsletter Section - Full Width */}
          <div className="w-full bg-brand-50 rounded-lg p-6 mb-8">
            <div className="max-w-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Stay in the loop
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Get exclusive deals, new product announcements, and community
                updates.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 min-w-0">
                  <EmailInput
                    value={email}
                    onChange={setEmail}
                    placeholder="Enter your email"
                    className="w-full text-gray-900 bg-white border-gray-300 focus:border-brand-500 focus:ring-brand-500"
                  />
                </div>
                <button
                  onClick={handleSubscribe}
                  className="px-6 py-2 bg-brand-600 text-white font-medium text-sm rounded-md hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 transition-colors"
                >
                  Subscribe
                </button>
              </div>
            </div>
          </div>

          {/* Contact Info - Full Width */}
          <div className="w-full border-t border-gray-200 pt-8 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center space-x-3">
                <MdEmail className="text-brand-500 text-lg" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Email Support
                  </p>
                  <a
                    href="mailto:info@sheconomy.in"
                    className="text-sm text-gray-600 hover:text-brand-600"
                  >
                    info@sheconomy.in
                  </a>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <MdPhone className="text-brand-500 text-lg" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Phone Support
                  </p>
                  <a
                    href="tel:+918448991181"
                    className="text-sm text-gray-600 hover:text-brand-600"
                  >
                    +918448991181
                  </a>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <MdLocationOn className="text-brand-500 text-lg" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Business Hours
                  </p>
                  <p className="text-sm text-gray-600">Mon-Fri 9AM-9PM IST</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer - Full Width with Different Background */}
      <div className="w-full bg-gray-100 border-t border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-6">
              <p className="text-sm text-gray-500">
                © 2025 SHEconomy. All rights reserved.
              </p>
              <div className="flex space-x-6">
                <Link
                  href="/privacy"
                  className="text-sm text-gray-500 hover:text-brand-600"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/terms"
                  className="text-sm text-gray-500 hover:text-brand-600"
                >
                  Terms of Service
                </Link>
                <Link
                  href="/account-deletion-guide"
                  className="text-sm text-gray-500 hover:text-brand-600"
                >
                  Delete Account
                </Link>
                <Link
                  href="/settings/privacy/data-usage"
                  className="text-sm text-gray-500 hover:text-brand-600"
                >
                  Cookie Settings
                </Link>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">🌍 India (English)</span>
              <Link
                href="/accessibility"
                className="text-sm text-gray-500 hover:text-brand-600"
              >
                Accessibility
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

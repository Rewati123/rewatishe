"use client";

import { motion } from "framer-motion";
import { Crown, Percent, GraduationCap, Shield, FileCheck, Headphones } from "lucide-react";

const differences = [
  {
    icon: Crown,
    title: "Women-First Marketplace",
    description: "A platform built exclusively to promote women-owned businesses.",
  },
  {
    icon: Percent,
    title: "Zero-Commission Model",
    description: "Better value for buyers and fair earnings for sellers.",
  },
  {
    icon: GraduationCap,
    title: "Learning & Engagement",
    description: "Attend sessions, learn from women founders, and connect beyond transactions.",
  },
];

const trustPoints = [
  {
    icon: Shield,
    text: "Verified women-led brands",
  },
  {
    icon: FileCheck,
    text: "Clear product details",
  },
  {
    icon: Headphones,
    text: "Platform support for buyers",
  },
];

const Difference = () => {
  return (
    <>
      <style jsx>{`
        .text-gradient {
          background: linear-gradient(to right, #da1d5c, #eb5b4c);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
      `}</style>
      
      <section id="difference" className="py-12 sm:py-16 md:py-20 bg-white">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-8 sm:mb-12 md:mb-16"
          >
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
              What Makes <span className="text-gradient">Sheconomy</span> Different
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto px-2">
              We're not just another marketplace. We're a movement supporting women entrepreneurs.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 mb-8 sm:mb-12 md:mb-16">
            {differences.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center p-5 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl bg-[#fcebe9] hover:bg-[#fce0db] transition-colors duration-300"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 mx-auto rounded-full bg-gradient-to-r from-[#da1d5c] to-[#eb5b4c] flex items-center justify-center mb-4 sm:mb-6">
                  <item.icon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" />
                </div>
                <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 mb-2 sm:mb-3">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Trust Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="p-5 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl bg-[#fcebe9] border border-pink-200"
          >
            <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-900 text-center mb-5 sm:mb-6 md:mb-8">
              Trust & Reliability
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {trustPoints.map((point, index) => (
                <motion.div
                  key={point.text}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="flex items-center gap-3 sm:gap-4"
                >
                  <div className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-lg sm:rounded-xl bg-gradient-to-r from-[#da1d5c] to-[#eb5b4c] flex items-center justify-center shrink-0">
                    <point.icon className="w-5 h-5 sm:w-5.5 sm:h-5.5 md:w-6 md:h-6 text-white" />
                  </div>
                  <span className="font-medium text-gray-900 text-sm sm:text-base">{point.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
};

export default Difference;
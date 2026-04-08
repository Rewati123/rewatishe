"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  CheckCircle2,
  ArrowRight,
  Store,
  Package,
  Sparkles,
  ShoppingBag,
  Tag,
  Star,
  Heart,
  Gift,
  Shirt,
  Gem,
  Coffee,
  Palette,
  Home,
  Scissors,
  Flower2,
  Cookie,
  Ribbon,
  Crown,
  Wand2,
  Brush,
  Watch,
  Lamp,
  Cake,
  Leaf,
  Candy,
  Bag,
  Frame,
  PaintBucket,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ── Floating product icons scattered across the background ──
const FLOATING_ICONS = [
  { Icon: ShoppingBag, x: 5, y: 8, size: 28, delay: 0, opacity: 0.12 },
  { Icon: Shirt, x: 92, y: 12, size: 22, delay: 0.4, opacity: 0.1 },
  { Icon: Gem, x: 15, y: 75, size: 26, delay: 0.8, opacity: 0.13 },
  { Icon: Coffee, x: 85, y: 70, size: 20, delay: 0.2, opacity: 0.11 },
  { Icon: Palette, x: 50, y: 5, size: 24, delay: 1.0, opacity: 0.1 },
  { Icon: Heart, x: 78, y: 40, size: 18, delay: 0.6, opacity: 0.14 },
  { Icon: Tag, x: 8, y: 45, size: 22, delay: 0.3, opacity: 0.11 },
  { Icon: Gift, x: 65, y: 88, size: 26, delay: 0.9, opacity: 0.12 },
  { Icon: Flower2, x: 30, y: 90, size: 20, delay: 0.5, opacity: 0.1 },
  { Icon: Crown, x: 95, y: 55, size: 24, delay: 0.7, opacity: 0.13 },
  { Icon: Scissors, x: 3, y: 28, size: 18, delay: 1.1, opacity: 0.1 },
  { Icon: Cookie, x: 45, y: 92, size: 22, delay: 0.15, opacity: 0.11 },
  { Icon: Ribbon, x: 22, y: 15, size: 20, delay: 0.55, opacity: 0.12 },
  { Icon: Wand2, x: 70, y: 18, size: 24, delay: 0.35, opacity: 0.1 },
  { Icon: Brush, x: 88, y: 85, size: 20, delay: 0.75, opacity: 0.13 },
  { Icon: Watch, x: 12, y: 60, size: 22, delay: 0.45, opacity: 0.11 },
  { Icon: Lamp, x: 55, y: 80, size: 18, delay: 0.95, opacity: 0.1 },
  { Icon: Cake, x: 38, y: 5, size: 22, delay: 0.25, opacity: 0.12 },
  { Icon: Leaf, x: 80, y: 5, size: 20, delay: 0.65, opacity: 0.11 },
  { Icon: Star, x: 20, y: 38, size: 16, delay: 0.85, opacity: 0.14 },
  { Icon: Pencil, x: 60, y: 10, size: 18, delay: 1.2, opacity: 0.1 },
  { Icon: PaintBucket, x: 42, y: 78, size: 20, delay: 0.18, opacity: 0.11 },
  { Icon: Package, x: 97, y: 30, size: 22, delay: 0.58, opacity: 0.12 },
  { Icon: Home, x: 2, y: 88, size: 20, delay: 0.78, opacity: 0.1 },
];

// ── Confetti particle component ──
const Confetti = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      "#f43f5e",
      "#a855f7",
      "#3b82f6",
      "#10b981",
      "#f59e0b",
      "#ec4899",
      "#06b6d4",
    ];
    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 100,
      w: 6 + Math.random() * 8,
      h: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      opacity: 0.7 + Math.random() * 0.3,
    }));

    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.y += p.vy;
        p.x += p.vx;
        p.rotation += p.rotationSpeed;
        if (p.y > canvas.height) {
          p.y = -10;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame = requestAnimationFrame(animate);
    };
    animate();
    const timer = setTimeout(() => cancelAnimationFrame(frame), 5000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ opacity: 1 }}
    />
  );
};

// ── Main Thank You Page ──
const ThankYouPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shopName = searchParams?.get("shop") || "Your Shop";
  // uid is only present when user just completed the signup flow from /sellerlanding
  const newUserId = searchParams?.get("uid");

  const [visible, setVisible] = useState(false);
  const [showConfetti, setShowConfetti] = useState(true);
  const [countdown, setCountdown] = useState(10);

  // ── Track signup source & journey for newly created users only ──
  // uid is passed from ApplicationForm only on fresh signup, so existing
  // logged-in users who visit this page directly won't get their data overwritten.
  useEffect(() => {
    if (!newUserId) return;

    const trackSignup = async () => {
      try {
        const thankYouUrl = window.location.href;
        const landingUrl =
          document.referrer || "https://www.sheconomy.in/sellerlanding/";

        // Detect a simple browser name for the security-alert trigger
        const ua = navigator.userAgent;
        const browserName = ua.includes("Edg")
          ? "Edge"
          : ua.includes("Firefox")
            ? "Firefox"
            : ua.includes("Safari") && !ua.includes("Chrome")
              ? "Safari"
              : ua.includes("Chrome")
                ? "Chrome"
                : "Browser";

        const trackingInfo = {
          source: "sellerlanding_signup",
          landing_url: landingUrl,
          thank_you_url: thankYouUrl,
          shop_name: decodeURIComponent(shopName),
          referrer: document.referrer || null,
          user_agent: ua,
          screen: `${window.screen.width}x${window.screen.height}`,
          language: navigator.language,
          signed_up_at: new Date().toISOString(),
          // Fields consumed by the notify_security_alert DB trigger
          device: `${navigator.platform || "Web"}`,
          browser: browserName,
        };

        // Merge into existing device_info (don't overwrite other fields)
        const { data: existing } = await supabase
          .from("profiles")
          .select("device_info")
          .eq("id", newUserId)
          .single();

        // device_info may come back as a parsed object (JSONB) or a JSON
        // string (when column is TEXT in production) – handle both safely.
        const raw = existing?.device_info;
        const currentDeviceInfo =
          raw == null
            ? {}
            : typeof raw === "object"
              ? raw
              : (() => {
                  try {
                    return JSON.parse(raw);
                  } catch {
                    return {};
                  }
                })();

        const { error: updateErr } = await supabase
          .from("profiles")
          .update({
            device_info: { ...currentDeviceInfo, ...trackingInfo },
          })
          .eq("id", newUserId);

        if (updateErr) {
          console.warn(
            "[tracking] device_info update error:",
            updateErr.message,
          );
        }
      } catch (err) {
        // Tracking failure should never block the UX
        console.warn("[tracking] Failed to write device_info:", err.message);
      }
    };

    trackSignup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newUserId]);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(t);
  }, []);

  // Auto-redirect countdown
  useEffect(() => {
    const iv = setInterval(() => {
      setCountdown((n) => {
        if (n <= 1) {
          clearInterval(iv);
          router.push("/vendor/dashboard");
          return 0;
        }
        return n - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [router]);

  return (
    <>
      {showConfetti && <Confetti />}

      <div
        className="relative min-h-screen overflow-hidden flex items-center justify-center"
        style={{
          background:
            "linear-gradient(135deg, #fdf4ff 0%, #f0fdf4 50%, #eff6ff 100%)",
        }}
      >
        {/* Background mesh gradient blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full opacity-20"
            style={{
              background: "radial-gradient(circle, #c084fc, transparent 70%)",
            }}
          />
          <div
            className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-20"
            style={{
              background: "radial-gradient(circle, #34d399, transparent 70%)",
            }}
          />
          <div
            className="absolute top-[40%] left-[60%] w-[400px] h-[400px] rounded-full opacity-15"
            style={{
              background: "radial-gradient(circle, #fb7185, transparent 70%)",
            }}
          />
        </div>

        {/* Floating product icons */}
        {FLOATING_ICONS.map(({ Icon, x, y, size, delay, opacity }, idx) => (
          <div
            key={idx}
            className="absolute pointer-events-none"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              opacity: visible ? opacity : 0,
              transform: visible
                ? "translateY(0) scale(1)"
                : "translateY(20px) scale(0.8)",
              transition: `all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) ${delay + 0.3}s`,
              animation: `float-${idx % 3} ${4 + (idx % 3)}s ease-in-out infinite ${delay}s`,
            }}
          >
            <Icon
              style={{
                width: size,
                height: size,
                color: ["#a855f7", "#ec4899", "#10b981", "#f59e0b", "#3b82f6"][
                  idx % 5
                ],
              }}
              strokeWidth={1.5}
            />
          </div>
        ))}

        {/* CSS keyframes for floating animation */}
        <style>{`
          @keyframes float-0 { 0%,100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-12px) rotate(5deg); } }
          @keyframes float-1 { 0%,100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-8px) rotate(-4deg); } }
          @keyframes float-2 { 0%,100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-15px) rotate(3deg); } }
          @keyframes pulse-ring { 0% { transform: scale(1); opacity: 0.6; } 100% { transform: scale(1.8); opacity: 0; } }
          @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          @keyframes counter-spin { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        `}</style>

        {/* Main card */}
        <div
          className="relative z-10 w-full max-w-lg mx-4"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible
              ? "translateY(0) scale(1)"
              : "translateY(40px) scale(0.96)",
            transition: "all 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s",
          }}
        >
          <div
            className="rounded-3xl p-8 sm:p-10 text-center"
            style={{
              background: "rgba(255,255,255,0.85)",
              backdropFilter: "blur(20px)",
              boxShadow:
                "0 32px 80px rgba(0,0,0,0.08), 0 0 0 1px rgba(255,255,255,0.8) inset",
            }}
          >
            {/* Animated success icon */}
            <div className="relative flex items-center justify-center mb-8">
              {/* Pulsing rings */}
              <div
                className="absolute w-28 h-28 rounded-full border-2 border-emerald-300 opacity-60"
                style={{ animation: "pulse-ring 2s ease-out infinite" }}
              />
              <div
                className="absolute w-28 h-28 rounded-full border-2 border-emerald-300 opacity-40"
                style={{ animation: "pulse-ring 2s ease-out infinite 0.4s" }}
              />

              {/* Orbiting mini icons */}
              <div
                className="absolute w-28 h-28"
                style={{ animation: "spin-slow 8s linear infinite" }}
              >
                <div
                  className="absolute -top-2 left-1/2 -translate-x-1/2"
                  style={{ animation: "counter-spin 8s linear infinite" }}
                >
                  <div className="w-7 h-7 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                  </div>
                </div>
                <div
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2"
                  style={{ animation: "counter-spin 8s linear infinite" }}
                >
                  <div className="w-7 h-7 rounded-full bg-pink-100 border border-pink-200 flex items-center justify-center shadow-sm">
                    <Heart className="w-3.5 h-3.5 text-pink-500" />
                  </div>
                </div>
                <div
                  className="absolute top-1/2 -left-2 -translate-y-1/2"
                  style={{ animation: "counter-spin 8s linear infinite" }}
                >
                  <div className="w-7 h-7 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center shadow-sm">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                </div>
                <div
                  className="absolute top-1/2 -right-2 -translate-y-1/2"
                  style={{ animation: "counter-spin 8s linear infinite" }}
                >
                  <div className="w-7 h-7 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center shadow-sm">
                    <Store className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                </div>
              </div>

              {/* Center checkmark */}
              <div
                className="relative w-24 h-24 rounded-full flex items-center justify-center shadow-2xl"
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  boxShadow: "0 16px 40px rgba(16, 185, 129, 0.4)",
                }}
              >
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
            </div>

            {/* Text content */}
            <div
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(16px)",
                transition: "all 0.6s ease 0.4s",
              }}
            >
              <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase mb-2">
                🎉 Shop Created Successfully
              </p>
              <h1
                className="text-3xl sm:text-4xl font-black mb-3 leading-tight"
                style={{
                  background:
                    "linear-gradient(135deg, #7c3aed, #ec4899, #10b981)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  fontFamily: "'Georgia', serif",
                }}
              >
                You're Live!
              </h1>
              <p className="text-gray-600 text-base leading-relaxed mb-2">
                Congratulations!{" "}
                <span className="font-semibold text-gray-800">
                  {decodeURIComponent(shopName)}
                </span>{" "}
                is now open for business.
              </p>
              <p className="text-gray-500 text-sm mb-8">
                Your shop is verified and ready to welcome customers. Start
                adding products and grow your business! 🛍️
              </p>
            </div>

            {/* Stats pills */}
            <div
              className="flex gap-3 justify-center mb-8 flex-wrap"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(12px)",
                transition: "all 0.6s ease 0.55s",
              }}
            >
              {[
                {
                  icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                  label: "Verified Shop",
                  color: "emerald",
                },
                {
                  icon: <Heart className="w-3.5 h-3.5" />,
                  label: "Women Entrepreneur",
                  color: "pink",
                },
                {
                  icon: <Sparkles className="w-3.5 h-3.5" />,
                  label: "Instantly Active",
                  color: "purple",
                },
              ].map(({ icon, label, color }) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold`}
                  style={{
                    background:
                      color === "emerald"
                        ? "rgba(16,185,129,0.1)"
                        : color === "pink"
                          ? "rgba(236,72,153,0.1)"
                          : "rgba(139,92,246,0.1)",
                    color:
                      color === "emerald"
                        ? "#059669"
                        : color === "pink"
                          ? "#db2777"
                          : "#7c3aed",
                    border: `1px solid ${color === "emerald" ? "rgba(16,185,129,0.2)" : color === "pink" ? "rgba(236,72,153,0.2)" : "rgba(139,92,246,0.2)"}`,
                  }}
                >
                  {icon} {label}
                </span>
              ))}
            </div>

            {/* Auto-redirect notice + CTA */}
            <div
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(12px)",
                transition: "all 0.6s ease 0.7s",
              }}
            >
              {/* Progress bar countdown */}
              <div className="mb-5">
                <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                  <span>Redirecting to your dashboard</span>
                  <span className="font-semibold text-purple-600">
                    {countdown}s
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-linear"
                    style={{
                      width: `${((10 - countdown) / 10) * 100}%`,
                      background: "linear-gradient(90deg, #7c3aed, #ec4899)",
                    }}
                  />
                </div>
              </div>

              <button
                onClick={() => router.push("/vendor/dashboard")}
                className="w-full py-4 rounded-2xl font-bold text-white text-base flex items-center justify-center gap-2 transition-all duration-200 hover:opacity-90 hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: "linear-gradient(135deg, #7c3aed, #ec4899)",
                  boxShadow: "0 8px 24px rgba(124, 58, 237, 0.35)",
                }}
              >
                <Store className="w-5 h-5" />
                Go to Dashboard
                <ArrowRight className="w-5 h-5" />
              </button>

              <p className="text-xs text-gray-400 mt-4 flex items-center justify-center gap-1">
                <Package className="w-3 h-3" />
                Start adding products right away from your dashboard
              </p>
            </div>
          </div>

          {/* Bottom decorative row of tiny product icons */}
          <div
            className="flex items-center justify-center gap-4 mt-6"
            style={{
              opacity: visible ? 0.5 : 0,
              transition: "opacity 0.8s ease 1s",
            }}
          >
            {[
              ShoppingBag,
              Gem,
              Flower2,
              Cookie,
              Watch,
              Palette,
              Ribbon,
              Gift,
            ].map((Icon, i) => (
              <Icon
                key={i}
                className="text-gray-400"
                style={{
                  width: 14,
                  height: 14,
                  animation: `float-${i % 3} ${3 + (i % 2)}s ease-in-out infinite ${i * 0.15}s`,
                }}
                strokeWidth={1.5}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default ThankYouPage;
